import raw from '../data/kitchen.json'
import { chapters } from '../content/data'
import type { Section } from '../content/types'
import type { Case, Item, Mcq, ReviewCard, SecRef, Trap } from './types'

const k = raw as unknown as { items: Item[]; cases: Case[]; traps: Trap[]; cards: ReviewCard[] }

export const items = k.items
export const cases = k.cases
export const traps = k.traps
export const cards = k.cards

export const caseParts: Mcq[] = cases.flatMap((c) => c.parts)
// كل وحدة تُجاب: الأسئلة الأربعة وأجزاء القضايا
export const allAnswerable: Item[] = [...items, ...caseParts]
export const byId = new Map(allAnswerable.map((q) => [q.id, q]))
export const caseById = new Map(cases.map((c) => [c.id, c]))

export const LEVELS: Record<number, string> = { 1: 'تعريف', 2: 'تفريق بين متشابهات', 3: 'موقف تطبيقي', 4: 'حساب أو قراءة جدول' }

export const findSection = (ch: number, id: string): Section | undefined =>
  chapters.find((c) => c.n === ch)?.sections.find((s) => s.id === id)

// أسئلة القسم: كل سؤال من الفصل نفسه تقع صفحته في نطاق القسم
export function sectionItems(ch: number, sec: Section): Item[] {
  return allAnswerable.filter((q) => q.ch === ch && q.page >= sec.pages[0] && q.page <= sec.pages[1])
}

export const secHref = (s: SecRef) => `/manager/${s.ch}#${s.id}`
export const secLabel = (s: SecRef) => `${s.num ? s.num + ' ' : ''}${s.title.replace(/\*\*/g, '')}`
