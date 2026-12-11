// تجهيز التدريب وقت البناء من content/ (وجدول الخطة من DESIGN.md). لا نص جديد: كل ما هنا منقول.
import { sectionForPage } from '../content/parse'
import type { Block, Chapter, Section, TableBlock } from '../content/types'
import type { Case, Item, Mcq, ReviewCard, SecRef, Trap } from './types'

const ref = (c: Chapter, s: Section): SecRef => ({ ch: c.n, id: s.id, num: s.num, title: s.title, pageLabel: s.pageLabel })

export function secFor(chapters: Chapter[], ch: number, page: number, id: string): SecRef {
  const hit = sectionForPage(chapters, page, ch)
  if (!hit) throw new Error(`سؤال ${id}: ص${page} لا تقع في أي قسم من الفصل ${ch}`)
  return ref(hit.ch, hit.sec)
}

type Raw = Record<string, unknown> & { id: string; type: string }

export function prepareQuestions(raw: Raw[], chapters: Chapter[]) {
  const items: Item[] = []
  const cases: Case[] = []
  for (const r of raw) {
    if (r.type === 'case') {
      const parts = (r.parts as Raw[]).map((p) => ({ ...p, caseId: r.id, sec: secFor(chapters, p.ch as number, p.page as number, p.id) }) as unknown as Mcq)
      cases.push({ id: r.id, type: 'case', title: r.title as string, story: r.story as string, parts })
      continue
    }
    if (!['mcq', 'tf', 'order', 'match'].includes(r.type)) throw new Error(`سؤال ${r.id}: نوع غير معروف ${r.type}`)
    if (r.type === 'mcq' && r.answer !== 0) throw new Error(`سؤال ${r.id}: الصحيح ليس أول خيار`)
    items.push({ ...r, sec: secFor(chapters, r.ch as number, r.page as number, r.id) } as unknown as Item)
  }
  return { items, cases }
}

function walk(blocks: Block[], fn: (b: Block) => void) {
  for (const b of blocks) {
    fn(b)
    if (b.t === 'list') b.items.forEach((it) => walk(it.children, fn))
  }
}

export function collectTraps(chapters: Chapter[]): Trap[] {
  const out: Trap[] = []
  for (const c of chapters)
    for (const s of c.sections) walk(s.blocks, (b) => b.t === 'note' && b.kind === 'trap' && out.push({ text: b.text, sec: ref(c, s) }))
  return out
}

// ---------- بطاقات المراجعة من جداول المصطلحات والتعريفات ----------
// جدول صفوف: الوجه أول عمود (بعد #)، والظهر بقية الأعمدة بأسمائها.
// جدول أعمدة (رأس العمود الأول عبارة طويلة): كل عمود بطاقة، والخلية «**مصطلح:** تعريف» بطاقة وحدها.
// المقارنات وجدول القرار والأشجار ليست مصطلحات وتعريفات فلا تدخل.
const TERM_DEF = /^\*\*([^*]+?):?\*\*:?\s*(.+)$/

function tableCards(t: TableBlock, sec: SecRef, out: ReviewCard[]) {
  if (t.variant) return
  const id = (k: number) => `${t.id}-${k}`
  const columnTable = t.head[0].split(/\s+/).length > 2
  if (columnTable) {
    t.head.forEach((h, c) => {
      const cells = t.rows.map((r) => r[c]).filter(Boolean)
      const split = cells.map((x) => x.match(TERM_DEF))
      if (split.every(Boolean))
        split.forEach((m, k) => out.push({ id: id(c * 100 + k), front: m![1], back: [{ label: h, text: m![2] }], sec }))
      else out.push({ id: id(c * 100), front: h, back: cells.map((text) => ({ text })), sec })
    })
    return
  }
  const skip = t.head[0] === '#' ? 1 : 0
  const carry = t.rows.some((r) => !r[skip]) // صفوف تكمل مهمة الصف السابق (3.6)
  let last = ''
  t.rows.forEach((r, k) => {
    last = r[skip] || last
    const frontCols = carry ? [skip, skip + 1] : [skip]
    const front = carry ? `${last} · ${r[skip + 1]}` : r[skip]
    const back = t.head
      .map((label, c) => ({ label, text: r[c] }))
      .filter((x, c) => c >= skip && !frontCols.includes(c) && x.text)
    out.push({ id: id(k), front, back, sec })
  })
}

export function buildCards(chapters: Chapter[]): ReviewCard[] {
  const out: ReviewCard[] = []
  for (const c of chapters) for (const s of c.sections) walk(s.blocks, (b) => b.t === 'table' && tableCards(b, ref(c, s), out))
  return out
}
