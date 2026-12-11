// منطق الرحلة الخالص: القفل، وسؤالا «قبل أن تقرئي»، وأسئلة «اعتماد رغد». مختبر في tests/
import { shuffle, type Rng } from '../kitchen/engine'
import type { Item } from '../kitchen/types'

export const GATE_SIZE = 5
export const GATE_PASS = 4
export const PRETEST_SIZE = 2
export const CLOSING = 7 // الختام بعد المحطة 6

// القفل على الرحلة فقط: المحطة n تُفتح باعتماد n−1، والختام باعتماد 6
export const isUnlocked = (n: number, passed: readonly number[]) => n === 1 || passed.includes(n - 1)

export const gatePassed = (correct: number) => correct >= GATE_PASS

// المحطة التالية التي لم تُعتمد بعد (أو الختام)
export const nextStation = (passed: readonly number[]) => {
  for (let n = 1; n <= 6; n++) if (!passed.includes(n)) return n
  return CLOSING
}

// «قبل أن تقرئي»: سؤالا استرجاع من بنك الفصل، مستوى 1 أو 2. اخترتُ mcq وtf لأنها تُجاب بنقرة
export function pickPretest(items: readonly Item[], ch: number, rng: Rng = Math.random): Item[] {
  const pool = items.filter((q) => q.ch === ch && (q.l === 1 || q.l === 2) && (q.type === 'mcq' || q.type === 'tf'))
  return shuffle(pool, rng).slice(0, PRETEST_SIZE)
}

// «اعتماد رغد»: 5 أسئلة عشوائية من الفصل، ومن الفصل الثاني واحد منها من فصل سابق.
// المحاولة الجديدة تفضّل أسئلة لم تظهر في المحاولة السابقة.
export function pickGate(items: readonly Item[], ch: number, previous: readonly string[] = [], rng: Rng = Math.random): Item[] {
  const fresh = (pool: Item[], n: number) => {
    const s = shuffle(pool, rng)
    const unseen = s.filter((q) => !previous.includes(q.id))
    return [...unseen, ...s.filter((q) => previous.includes(q.id))].slice(0, n)
  }
  const own = items.filter((q) => q.ch === ch)
  if (ch === 1) return fresh(own, GATE_SIZE)
  const earlier = items.filter((q) => q.ch < ch)
  return shuffle([...fresh(own, GATE_SIZE - 1), ...fresh(earlier, 1)], rng)
}
