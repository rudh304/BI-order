import { describe, expect, it } from 'vitest'
import { loadChapters, loadLabs } from '../scripts/build-content'
import {
  actionsFor,
  basketKindItems,
  bestPoint,
  breakEvenCups,
  CROISSANT,
  dirtyRows,
  etlItems,
  feasible,
  gradeFlaw,
  gradeSort,
  invoices,
  journeyItems,
  LATTE,
  profit,
  ruleFor,
  totalCount,
  withLatte,
  zAt,
} from '../src/labs/logic'

const chapters = loadChapters()
const L = loadLabs(chapters)
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}
const allRight = (items: { id: string; bin: string }[]) => Object.fromEntries(items.map((i) => [i.id, i.bin]))

describe('البرمجة الخطية (ص40)', () => {
  it('Z عند A وB وC = 379.76 و680 و480، والأعظم B', () => {
    const at = Object.fromEntries(L.lp.points.map((p) => [p.name, zAt(L.lp, p)]))
    expect(at).toEqual({ A: 379.76, B: 680, C: 480 })
    expect(bestPoint(L.lp).name).toBe('B')
  })
  it('أرقام السلايد بالضبط: Max Z = 40X₁ + 36X₂ والقيود الثلاثة والنقاط', () => {
    expect(L.lp.objective).toBe('Max Z = 40X₁ + 36X₂')
    expect(L.lp.constraints).toEqual(['5X₁ + 3X₂ ≥ 45', 'X₁ ≤ 8', 'X₂ ≤ 10'])
    expect(L.lp.points).toEqual([
      { name: 'A', x1: 8, x2: 1.66 },
      { name: 'B', x1: 8, x2: 10 },
      { name: 'C', x1: 3, x2: 10 },
    ])
    for (const p of L.lp.points) expect(feasible(L.lp, p)).toBe(true)
  })
})

describe('ماذا لو / البحث عن الهدف (مثال المقهى)', () => {
  it('نقطة التعادل 200 كوب، كما في STORY.md', () => {
    expect(L.whatIf).toMatchObject({ price: 14, cost: 5, fixed: 1800, breakEven: 200 })
    expect(breakEvenCups(L.whatIf, L.whatIf.price)).toBe(200)
    expect(breakEvenCups(L.whatIf, L.whatIf.price)).toBe(L.whatIf.breakEven)
    expect(profit(L.whatIf, 14, 200)).toBe(0)
  })
  it('ماذا لو: رفع السعر ريالين مع 200 كوب يعطي ربحًا 400، والبحث عن الهدف عند 16 يعطي 164 كوبًا', () => {
    expect(profit(L.whatIf, 16, 200)).toBe(400)
    expect(breakEvenCups(L.whatIf, 16)).toBe(164)
    expect(breakEvenCups(L.whatIf, 5)).toBe(Infinity)
  })
})

describe('جدول القرار (ص37)', () => {
  it('كل تركيبة من الشروط الثلاثة تضيء عمودًا واحدًا وإجراءاته كما في السلايد', () => {
    const expected: Record<string, [number, string[]]> = {
      YYY: [0, ['5% discount', 'Additional 5% discount']],
      YYN: [1, ['5% discount']],
      YNY: [2, ['$25 bonus coupon']],
      YNN: [3, ['$25 bonus coupon']],
      NYY: [4, ['$5 bonus coupon']],
      NYN: [5, ['$5 bonus coupon']],
      NNY: [6, ['$5 bonus coupon']],
      NNN: [7, ['$5 bonus coupon']],
    }
    for (const [k, [rule, acts]] of Object.entries(expected)) {
      const r = ruleFor(L.decision, k.split('') as ('Y' | 'N')[])
      expect(r, k).toBe(rule)
      expect(actionsFor(L.decision, r)).toEqual(acts)
    }
    expect(L.decision.conditions.map((c) => c.label)).toEqual(['Preferred Customer', 'Order $1,000 or more', 'Used our charge card'])
  })
})

describe('تصحيح معامل الفرز', () => {
  it('رحلة الطلب: أسئلة المقهى الستة من STORY.md، كل واحد إلى فئته', () => {
    expect(L.journey.examples).toEqual({ OLTP: '"**Who** bought X?"', OLAP: '"**How many** people bought X?"' })
    expect(L.journey.hints).toEqual({ OLTP: 'من/معاملة محددة', OLAP: 'كم/تحليل عبر الزمن' })
    for (let s = 1; s < 10; s++) {
      const items = journeyItems(L.journey, seeded(s))
      expect(items).toHaveLength(6)
      expect(items.filter((i) => i.bin === 'OLTP: Who bought')).toHaveLength(3)
      expect(items.find((i) => i.text === 'هل دفعت سارة طلب 7:42 بالبطاقة؟')!.bin).toBe('OLTP: Who bought')
      expect(items.find((i) => i.text === 'كم لاتيه بيع في كل فرع خلال رمضان؟')!.bin).toBe('OLAP: How many')
      expect(gradeSort(items, allRight(items)).every(Boolean)).toBe(true)
      const swapped = Object.fromEntries(items.map((i) => [i.id, i.bin === L.journey.bins[0] ? L.journey.bins[1] : L.journey.bins[0]]))
      expect(gradeSort(items, swapped).some(Boolean)).toBe(false)
    }
    expect(L.journey.stops.map((s) => s.label)).toEqual(['نقطة البيع (OLTP)', 'ETL', 'المستودع', 'متجر بيانات المبيعات', 'سؤال OLAP'])
  })
  it('رتبي ETL: السحب استخراج، والتوحيد والضم تحويل، والنقل تحميل', () => {
    const items = etlItems(L.etl, seeded(2))
    const by = Object.fromEntries(items.map((i) => [i.text, i.bin]))
    expect(by).toEqual({ 'سحب من التطبيق': 'E', 'توحيد التاريخ': 'T', 'ضم الفروع': 'T', 'نقل للمستودع': 'L' })
    expect(gradeSort(items, allRight(items)).every(Boolean)).toBe(true)
    expect(gradeSort(items, { ...allRight(items), [items.find((i) => i.text === 'ضم الفروع')!.id]: 'E' }).filter((x) => !x)).toHaveLength(1)
  })
  it('سلة الزبون: الأمثلة إلى أنماطها، ومقطعا المحطة 4 إلى الارتباط والتجميع', () => {
    const items = basketKindItems(L.basket, seeded(4))
    expect(items).toHaveLength(6)
    expect(items.find((i) => i.text.includes('من يطلب لاتيه'))!.bin).toBe('علاقات ارتباطية')
    expect(items.find((i) => i.text.includes('ثلاث مجموعات'))!.bin).toBe('التجميع')
    expect(gradeSort(items, allRight(items)).every(Boolean)).toBe(true)
  })
})

describe('سلة الزبون: الفواتير', () => {
  it('8 فواتير، اللاتيه في 5، والكرواسون مع اللاتيه في 4، وهو الأكثر تكرارًا معه', () => {
    const inv = invoices(L.basket)
    expect(inv).toHaveLength(8)
    expect(totalCount(inv, LATTE)).toBe(5)
    const w = withLatte(inv)
    expect(w[CROISSANT]).toBe(4)
    expect(Object.entries(w).sort((a, b) => b[1] - a[1])[0][0]).toBe(CROISSANT)
  })
})

describe('جدول متسخ', () => {
  it('8 صفوف وخمسة خلل، وكل خلل يقبل الإجابة الصحيحة ويرفض غيرها', () => {
    const rows = dirtyRows(L.dirty.rows)
    expect(rows).toHaveLength(8)
    expect(rows.filter((r) => r.flaw).map((r) => r.flaw!.key).sort()).toEqual(['duplicate', 'format', 'missing', 'outlier', 'validity'])
    const f = L.dirty.flaws
    expect(gradeFlaw(f.format.accept, 'اتساق البيانات')).toBe(true)
    expect(gradeFlaw(f.format.accept, 'تحويل البيانات')).toBe(false)
    expect(gradeFlaw(f.validity.accept, 'صلاحية البيانات')).toBe(true)
    expect(gradeFlaw(f.validity.accept, 'دقة محتوى البيانات')).toBe(false)
    expect(gradeFlaw(f.missing.accept, 'تنظيف البيانات')).toBe(true)
    expect(gradeFlaw(f.duplicate.accept, 'تنظيف البيانات')).toBe(true)
    expect(gradeFlaw(f.duplicate.accept, 'تقليل البيانات')).toBe(false)
    expect(gradeFlaw(f.outlier.accept, 'تنظيف البيانات')).toBe(true)
    // كل إجابة مقبولة اسمٌ موجود فعلًا في الخيارات
    for (const fl of Object.values(f)) for (const a of fl.accept) expect([...L.dirty.tasks, ...L.dirty.props]).toContain(a)
  })
  it('صف الجنس «جميع ما سبق» هو مثال 3.3 حرفيًا', () => {
    const rows = dirtyRows(L.dirty.rows)
    expect(rows.find((r) => r.flaw?.key === 'validity')!.cells[5]).toBe('جميع ما سبق')
    expect(L.dirty.flaws.validity.quotes[0].text).toContain('جميع ما سبق')
  })
})

describe('روابط «هذا اسمه في المنهج»', () => {
  it('كل معمل يشير إلى أقسام موجودة بمعرّف s-X-Y', () => {
    const labsTerms = [L.journey, L.etl, L.dirty, L.basket, L.decision, L.lp, L.whatIf].flatMap((x) => x.terms)
    for (const t of labsTerms) {
      expect(t.id).toBe(`s-${t.num.replace('.', '-')}`)
      expect(chapters.find((c) => c.n === t.ch)!.sections.some((s) => s.id === t.id)).toBe(true)
    }
  })
})
