// التقدّم: أخطائي (Leitner) وآخر نتيجة لكل سؤال والمحطات المعتمدة. في localStorage إن وُجد، وإلا في الذاكرة فقط
import { useSyncExternalStore } from 'react'
import { load, save } from '../storage'
import { dayNumber, record, type Deck } from './engine'

export interface KitchenState {
  deck: Deck
  results: Record<string, { ok: boolean; at: number }>
  passed: number[] // المحطات التي اعتمدتها رغد
}

const DEFAULT: KitchenState = { deck: {}, results: {}, passed: [] }

function initial(): KitchenState {
  const s = load<Partial<KitchenState> | null>('kitchen', null)
  if (!s || typeof s !== 'object') return DEFAULT
  const passed = Array.isArray(s.passed) ? s.passed.filter((n) => Number.isInteger(n) && n >= 1 && n <= 6) : []
  return { deck: s.deck ?? {}, results: s.results ?? {}, passed }
}

let state: KitchenState = typeof window === 'undefined' ? DEFAULT : initial()
const listeners = new Set<() => void>()

function set(next: KitchenState) {
  state = next
  save('kitchen', state)
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useKitchen = () => useSyncExternalStore(subscribe, () => state, () => DEFAULT)

export function recordAnswer(id: string, ok: boolean) {
  set({
    ...state,
    deck: record(state.deck, id, ok, dayNumber()),
    results: { ...state.results, [id]: { ok, at: Date.now() } },
  })
}


export const passStation = (n: number) => {
  if (!state.passed.includes(n)) set({ ...state, passed: [...state.passed, n].sort() })
}
