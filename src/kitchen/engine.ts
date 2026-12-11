// منطق التدريب الخالص (بلا واجهة): الخلط، والتصحيح، وصناديق Leitner. مختبر في tests/
import type { Item, Match, Mcq, Order } from './types'

export type Rng = () => number

export function shuffle<T>(a: readonly T[], rng: Rng = Math.random): T[] {
  const out = a.slice()
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// خلط لا يعيد الترتيب الأصلي نفسه (وإلا صار الجواب مكشوفًا)
function shuffleAway<T>(a: readonly T[], rng: Rng): T[] {
  if (a.length < 2) return a.slice()
  for (let k = 0; k < 8; k++) {
    const s = shuffle(a, rng)
    if (s.some((x, i) => x !== a[i])) return s
  }
  return [...a.slice(1), a[0]]
}

export const mcqOptions = (q: Mcq, rng: Rng = Math.random) => shuffleAway(q.options, rng)
export const orderItems = (q: Order, rng: Rng = Math.random) => shuffleAway(q.items, rng)
// الطرف الأيمن بلا تكرار: قد يصلح خيار واحد لأكثر من صف
export const matchChoices = (q: Match, rng: Rng = Math.random) => shuffle([...new Set(q.pairs.map((p) => p[1]))], rng)

export type Response =
  | { type: 'mcq'; choice: string }
  | { type: 'tf'; value: boolean }
  | { type: 'order'; seq: string[] }
  | { type: 'match'; picks: (string | null)[] }

export const correctOption = (q: Mcq) => q.options[q.answer]

// موضع بموضع: هل العنصر في مكانه الصحيح؟
export const orderPositions = (q: Order, seq: string[]) => q.items.map((it, i) => seq[i] === it)

// صف بصف، والتطابق نصي: أي اختيار نصه نص الطرف الأيمن صحيح
export const matchRows = (q: Match, picks: (string | null)[]) => q.pairs.map((p, i) => picks[i] === p[1])

export function grade(item: Item, r: Response): boolean {
  if (item.type !== r.type) throw new Error(`نوع الإجابة ${r.type} لا يطابق السؤال ${item.id}`)
  switch (item.type) {
    case 'mcq':
      return (r as { choice: string }).choice === correctOption(item)
    case 'tf':
      return (r as { value: boolean }).value === item.answer
    case 'order': {
      const seq = (r as { seq: string[] }).seq
      return seq.length === item.items.length && orderPositions(item, seq).every(Boolean)
    }
    case 'match':
      return matchRows(item, (r as { picks: (string | null)[] }).picks).every(Boolean)
  }
}

// ---------- أخطائي: Leitner ----------
// الخطأ يرجع للصندوق 1. الصناديق 1/2/3 تظهر بعد 0/1/3 أيام. ثلاث إجابات صحيحة متتالية تُخرجه.
export interface LeitnerCard {
  box: 1 | 2 | 3
  due: number // رقم اليوم
  streak: number
}
export type Deck = Record<string, LeitnerCard>

export const BOX_DAYS = [0, 1, 3] as const
export const STREAK_TO_LEAVE = 3

export function record(deck: Deck, id: string, ok: boolean, today: number): Deck {
  const next = { ...deck }
  if (!ok) {
    next[id] = { box: 1, due: today + BOX_DAYS[0], streak: 0 }
    return next
  }
  const card = deck[id]
  if (!card) return deck // صحيح من البداية: لا يدخل أخطائي
  const streak = card.streak + 1
  if (streak >= STREAK_TO_LEAVE) {
    delete next[id]
    return next
  }
  const box = Math.min(streak + 1, 3) as 1 | 2 | 3
  next[id] = { box, due: today + BOX_DAYS[box - 1], streak }
  return next
}

export const dueIds = (deck: Deck, today: number) =>
  Object.entries(deck)
    .filter(([, c]) => c.due <= today)
    .map(([id]) => id)

// رقم اليوم بالتوقيت المحلي
export const dayNumber = (d: Date = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000)

// اختيار n سؤالًا عشوائيًا (مخلوطة بين الفصول)، أو مرتبة حسب الفصل عند الطلب
export function pick<T extends { ch: number }>(pool: readonly T[], n: number, byChapter = false, rng: Rng = Math.random): T[] {
  const chosen = shuffle(pool, rng).slice(0, n)
  return byChapter ? chosen.sort((a, b) => a.ch - b.ch) : chosen
}
