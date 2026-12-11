import { describe, expect, it } from 'vitest'
import { loadChapters, loadKitchen } from '../scripts/build-content'
import { BOX_DAYS, dueIds, grade, matchChoices, matchRows, mcqOptions, orderItems, orderPositions, pick, record, shuffle, type Deck } from '../src/kitchen/engine'
import { sectionForPage } from '../src/content/parse'
import type { Match, Mcq, Order, Tf } from '../src/kitchen/types'

const chapters = loadChapters()
const kitchen = loadKitchen(chapters)
const mcqs = kitchen.items.filter((q): q is Mcq => q.type === 'mcq')
const orders = kitchen.items.filter((q): q is Order => q.type === 'order')
const matches = kitchen.items.filter((q): q is Match => q.type === 'match')
const tfs = kitchen.items.filter((q): q is Tf => q.type === 'tf')

// مولد عشوائي ثابت البذرة لنتائج قابلة للتكرار
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

describe('الخلط', () => {
  it('shuffle يحافظ على العناصر نفسها', () => {
    const a = [1, 2, 3, 4, 5, 6]
    expect(shuffle(a, seeded(1)).sort()).toEqual(a)
  })

  it('خيارات mcq مخلوطة: كل الخيارات موجودة، والصحيح لا يبقى أولًا دائمًا', () => {
    const rng = seeded(7)
    let firstIsCorrect = 0
    for (const q of mcqs) {
      const shown = mcqOptions(q, rng)
      expect([...shown].sort()).toEqual([...q.options].sort())
      expect(shown).not.toEqual(q.options) // لا يُعرض بترتيب الملف أبدًا
      if (shown[0] === q.options[0]) firstIsCorrect++
    }
    expect(firstIsCorrect / mcqs.length).toBeLessThan(0.5)
  })

  it('عناصر order مخلوطة ولا تُعرض بالترتيب الصحيح', () => {
    const rng = seeded(3)
    for (const q of orders) {
      const shown = orderItems(q, rng)
      expect([...shown].sort()).toEqual([...q.items].sort())
      expect(shown).not.toEqual(q.items)
    }
  })

  it('اختيارات match بلا تكرار وتغطي كل الأطراف اليمنى', () => {
    for (const q of matches) {
      const ch = matchChoices(q, seeded(5))
      expect(new Set(ch).size).toBe(ch.length)
      expect(new Set(ch)).toEqual(new Set(q.pairs.map((p) => p[1])))
    }
  })

  it('الاختبار المخلوط يخلط الفصول افتراضيًا ويرتبها عند الطلب', () => {
    const mixed = pick(kitchen.items, 20, false, seeded(11))
    expect(mixed).toHaveLength(20)
    expect(new Set(mixed.map((q) => q.ch)).size).toBeGreaterThan(2)
    const sorted = mixed.map((q) => q.ch)
    expect(sorted).not.toEqual([...sorted].sort((a, b) => a - b))
    const byCh = pick(kitchen.items, 20, true, seeded(11)).map((q) => q.ch)
    expect(byCh).toEqual([...byCh].sort((a, b) => a - b))
  })
})

describe('تصحيح الأنواع الخمسة', () => {
  it('mcq: الصحيح أول خيار في الملف، وغيره خطأ', () => {
    for (const q of mcqs) {
      expect(grade(q, { type: 'mcq', choice: q.options[0] })).toBe(true)
      for (const o of q.options.slice(1)) expect(grade(q, { type: 'mcq', choice: o })).toBe(false)
    }
  })

  it('tf', () => {
    for (const q of tfs) {
      expect(grade(q, { type: 'tf', value: q.answer })).toBe(true)
      expect(grade(q, { type: 'tf', value: !q.answer })).toBe(false)
    }
  })

  it('order: الترتيب المخزن صحيح، وأي تبديل خطأ ويُحدد موضعه', () => {
    for (const q of orders) {
      expect(grade(q, { type: 'order', seq: q.items })).toBe(true)
      const swapped = [q.items[1], q.items[0], ...q.items.slice(2)]
      expect(grade(q, { type: 'order', seq: swapped })).toBe(false)
      expect(orderPositions(q, swapped).slice(0, 2)).toEqual([false, false])
      expect(grade(q, { type: 'order', seq: q.items.slice(0, -1) })).toBe(false)
    }
  })

  it('match: التطابق نصي، والتكرار في الطرف الأيمن مقبول', () => {
    for (const q of matches) {
      const right = q.pairs.map((p) => p[1])
      expect(grade(q, { type: 'match', picks: right })).toBe(true)
      expect(grade(q, { type: 'match', picks: right.map(() => null) })).toBe(false)
      const other = right.findIndex((r) => r !== right[0])
      if (other > 0) {
        const picks = [...right]
        picks[0] = right[other]
        expect(grade(q, { type: 'match', picks })).toBe(false)
        expect(matchRows(q, picks)[0]).toBe(false)
      }
    }
    // سؤال فيه طرف أيمن مكرر: صفان بالنص نفسه كلاهما صحيح
    const dup = matches.find((q) => new Set(q.pairs.map((p) => p[1])).size < q.pairs.length)!
    expect(grade(dup, { type: 'match', picks: dup.pairs.map((p) => p[1]) })).toBe(true)
  })

  it('case: كل جزء mcq يُصحح وحده، والصحيح أول خيار', () => {
    expect(kitchen.cases.length).toBeGreaterThan(0)
    for (const c of kitchen.cases)
      for (const p of c.parts) {
        expect(p.caseId).toBe(c.id)
        expect(grade(p, { type: 'mcq', choice: p.options[0] })).toBe(true)
        expect(grade(p, { type: 'mcq', choice: p.options[1] })).toBe(false)
      }
  })
})

describe('أخطائي (Leitner)', () => {
  const T = 100

  it('الخطأ يُدخل السؤال الصندوق 1 ويظهر اليوم', () => {
    const d = record({}, 'q', false, T)
    expect(d.q).toEqual({ box: 1, due: T, streak: 0 })
    expect(dueIds(d, T)).toEqual(['q'])
  })

  it('الإجابة الصحيحة لسؤال خارج أخطائي لا تُدخله', () => {
    expect(record({}, 'q', true, T)).toEqual({})
  })

  it('ثلاث صحيحة متتالية تُخرجه، والصناديق تظهر بعد 0/1/3 أيام', () => {
    let d: Deck = record({}, 'q', false, T)
    d = record(d, 'q', true, T)
    expect(d.q).toEqual({ box: 2, due: T + BOX_DAYS[1], streak: 1 })
    expect(dueIds(d, T)).toEqual([])
    expect(dueIds(d, T + 1)).toEqual(['q'])
    d = record(d, 'q', true, T + 1)
    expect(d.q).toEqual({ box: 3, due: T + 1 + BOX_DAYS[2], streak: 2 })
    expect(dueIds(d, T + 3)).toEqual([])
    expect(dueIds(d, T + 4)).toEqual(['q'])
    d = record(d, 'q', true, T + 4)
    expect(d.q).toBeUndefined()
  })

  it('خطأ في المنتصف يرجعه للصندوق 1 ويصفّر العدّ', () => {
    let d: Deck = record({}, 'q', false, T)
    d = record(d, 'q', true, T)
    d = record(d, 'q', true, T + 1)
    d = record(d, 'q', false, T + 4)
    expect(d.q).toEqual({ box: 1, due: T + 4, streak: 0 })
    d = record(d, 'q', true, T + 4)
    d = record(d, 'q', true, T + 5)
    expect(d.q?.streak).toBe(2)
  })
})

describe('الربط بالأقسام', () => {
  it('معرّفات الأقسام فريدة في كل فصل، والقسم المرقم X.Y معرّفه s-X-Y', () => {
    for (const c of chapters) {
      const ids = c.sections.map((s) => s.id)
      expect(new Set(ids).size, `الفصل ${c.n}`).toBe(ids.length)
      for (const s of c.sections) if (s.num) expect(s.id).toBe(`s-${s.num.replace('.', '-')}`)
    }
  })

  it('«اختبريني» لكل قسم يحوي أسئلة صفحاته فقط، وكل سؤال يظهر في قسمه', () => {
    const all = [...kitchen.items, ...kitchen.cases.flatMap((c) => c.parts)]
    for (const q of all) {
      const sec = chapters.find((c) => c.n === q.ch)!.sections.find((s) => s.id === q.sec.id)!
      expect(q.page >= sec.pages[0] && q.page <= sec.pages[1], `${q.id} في ${sec.id}`).toBe(true)
    }
  })

  it('كل page في الأسئلة (وأجزاء القضايا) يطابق قسمًا موجودًا في فصله', () => {
    const all = [...kitchen.items, ...kitchen.cases.flatMap((c) => c.parts)]
    expect(all.length).toBe(173 + 18)
    for (const q of all) {
      const hit = sectionForPage(chapters, q.page, q.ch)
      expect(hit, `${q.id} ص${q.page}`).not.toBeNull()
      expect(q.sec.id).toBe(hit!.sec.id)
      expect(chapters.find((c) => c.n === q.ch)!.sections.some((s) => s.id === q.sec.id)).toBe(true)
    }
  })

  it('كل فخ وكل بطاقة مربوطة بقسم موجود، والبطاقات منقولة من الجداول حرفيًا', () => {
    const ids = new Set(chapters.flatMap((c) => c.sections.map((s) => `${c.n}:${s.id}`)))
    for (const t of kitchen.traps) expect(ids.has(`${t.sec.ch}:${t.sec.id}`)).toBe(true)
    const src = JSON.stringify(chapters)
    for (const c of kitchen.cards) {
      expect(ids.has(`${c.sec.ch}:${c.sec.id}`)).toBe(true)
      for (const b of c.back) expect(src.includes(JSON.stringify(b.text).slice(1, -1))).toBe(true)
    }
  })
})
