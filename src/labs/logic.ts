// منطق المعامل الخالص: الحساب والتصحيح. مختبر في tests/labs.test.ts
import { shuffle, type Rng } from '../kitchen/engine'
import type { LabsData } from './prepare'

export const round2 = (x: number) => Math.round(x * 100) / 100

// ---------- البرمجة الخطية (ص40) ----------
export type LP = LabsData['lp']
export const zAt = (lp: LP, p: { x1: number; x2: number }) => round2(lp.z[0] * p.x1 + lp.z[1] * p.x2)
export const bestPoint = (lp: LP) => lp.points.reduce((a, b) => (zAt(lp, b) > zAt(lp, a) ? b : a))
// النقطة تحقق القيود؟ (بتسامح التقريب في 1.66)
export const feasible = (lp: LP, p: { x1: number; x2: number }) =>
  lp.line.a * p.x1 + lp.line.b * p.x2 >= lp.line.rhs - 0.05 && p.x1 <= lp.x1max && p.x2 <= lp.x2max && p.x1 >= 0 && p.x2 >= 0

// ---------- ماذا لو / البحث عن الهدف (مثال المقهى) ----------
export type WhatIf = LabsData['whatIf']
export const profit = (w: WhatIf, price: number, cups: number) => (price - w.cost) * cups - w.fixed
// البحث عن الهدف: الربح المطلوب = 0، فكم كوبًا؟ (المدخل اللازم للمخرج المطلوب)
export const breakEvenCups = (w: WhatIf, price: number) => (price > w.cost ? Math.ceil(w.fixed / (price - w.cost)) : Infinity)

// ---------- جدول القرار (ص37) ----------
export type Decision = LabsData['decision']
export function ruleFor(d: Decision, answers: ('Y' | 'N')[]) {
  return d.rules.findIndex((_, i) => d.conditions.every((c, k) => c.values[i] === answers[k]))
}
export const actionsFor = (d: Decision, rule: number) => d.actions.filter((a) => a.marks[rule]).map((a) => a.label)

// ---------- الفرز (رحلة الطلب، رتبي ETL، سلة الزبون) ----------
export interface SortItem {
  id: string
  text: string
  bin: string
}
export const gradeSort = (items: SortItem[], placed: Record<string, string>) => items.map((it) => placed[it.id] === it.bin)

// رحلة الطلب: أسئلة المقهى الستة من STORY.md، كل سؤال إلى «OLTP: Who bought» أو «OLAP: How many»
export const journeyBin = (j: LabsData['journey'], sys: 'OLTP' | 'OLAP') => j.bins.find((b) => b.startsWith(sys))!
export const journeyItems = (j: LabsData['journey'], rng: Rng = Math.random): SortItem[] =>
  shuffle(
    j.questions.map((q, i) => ({ id: `j${i}`, text: q.text, bin: journeyBin(j, q.sys) })),
    rng,
  )

export const etlItems = (e: LabsData['etl'], rng: Rng = Math.random): SortItem[] =>
  shuffle(
    e.cards.map((c, i) => ({ id: `e${i}`, text: c.text, bin: c.stage })),
    rng,
  )

// سلة الزبون (الجزء 2): أمثلة جدول 4.5 ومقطعا المحطة 4، إلى الأنماط الأربعة
export const basketKindItems = (b: LabsData['basket'], rng: Rng = Math.random): SortItem[] =>
  shuffle(
    [
      ...b.kinds.map((k, i) => ({ id: `k${i}`, text: k.example, bin: k.label })),
      ...b.storyExamples.map((s, i) => ({ id: `s${i}`, text: s.text, bin: s.label })),
    ],
    rng,
  )

// ---------- سلة الزبون (الجزء 1): فواتير مثال المقهى ----------
// العدد واللاتيه والكرواسون مع اللاتيه من STORY.md. الأصناف الأخرى (ماء، كوكيز) للتمويه فقط
export const LATTE = 'لاتيه'
export const CROISSANT = 'كرواسون'
export function invoices(b: LabsData['basket']): string[][] {
  const out: string[][] = []
  for (let i = 0; i < b.invoices; i++) {
    const inv: string[] = []
    if (i < b.latte) {
      inv.push(LATTE)
      if (i < b.croissantWithLatte) inv.push(CROISSANT)
      if (i === 1 || i === b.croissantWithLatte) inv.push('ماء')
      if (i === 3) inv.push('كوكيز')
    } else {
      const k = i - b.latte
      inv.push(...[[CROISSANT, 'ماء'], ['ماء'], ['كوكيز', 'ماء']][k % 3])
    }
    out.push(inv)
  }
  return out
}
// كم مرة يظهر كل صنف مع اللاتيه
export function withLatte(invs: string[][]) {
  const counts: Record<string, number> = {}
  for (const inv of invs) if (inv.includes(LATTE)) for (const it of inv) if (it !== LATTE) counts[it] = (counts[it] ?? 0) + 1
  return counts
}
export const totalCount = (invs: string[][], item: string) => invs.filter((i) => i.includes(item)).length

// ---------- جدول متسخ (مثال المقهى) ----------
export type FlawKey = 'missing' | 'outlier' | 'format' | 'validity' | 'duplicate'
export const DIRTY_COLUMNS = ['رقم الطلب', 'الفرع', 'التاريخ', 'الصنف', 'السعر', 'جنس الزبون'] as const
// ثمانية صفوف (العدد من STORY.md) فيها الخلل الخمسة من DESIGN.md. السعر 14 ريالًا من STORY.md، و9999 من مشهد المحطة 3
export function dirtyRows(n: number): { cells: string[]; flaw?: { col: number; key: FlawKey } }[] {
  const base = [
    ['1001', 'الحوية', '2026-10-01', 'لاتيه', '14', 'أنثى'],
    ['1002', 'الفرع 2', '2026-10-01', 'لاتيه', '14', 'ذكر'],
    ['1003', 'الحوية', '2026-10-02', 'لاتيه', '', 'أنثى'],
    ['1004', 'الفرع 3', '02/10/2026', 'لاتيه', '14', 'ذكر'],
    ['1005', 'الحوية', '2026-10-03', 'لاتيه', '9999', 'أنثى'],
    ['1006', 'الفرع 2', '2026-10-03', 'لاتيه', '14', 'جميع ما سبق'],
    ['1007', 'الحوية', '2026-10-04', 'لاتيه', '14', 'ذكر'],
    ['1007', 'الحوية', '2026-10-04', 'لاتيه', '14', 'ذكر'],
  ]
  const flaws: Record<number, { col: number; key: FlawKey }> = {
    2: { col: 4, key: 'missing' },
    3: { col: 2, key: 'format' },
    4: { col: 4, key: 'outlier' },
    5: { col: 5, key: 'validity' },
    7: { col: 0, key: 'duplicate' },
  }
  if (n !== base.length) throw new Error(`جدول متسخ: STORY.md يطلب ${n} صفوف والمثال فيه ${base.length}`)
  return base.map((cells, i) => ({ cells, flaw: flaws[i] }))
}
export const gradeFlaw = (accept: string[], choice: string) => accept.includes(choice)
