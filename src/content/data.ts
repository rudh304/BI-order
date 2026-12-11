import raw from '../data/chapters.json'
import type { Chapter } from './types'

export const chapters = raw as unknown as Chapter[]

export const getChapter = (n: number) => chapters.find((c) => c.n === n)

// ف1–2 محطات البيانات، ف3–6 محطات التحليل
export const kindOf = (n: number) => (n <= 2 ? 'data' : 'analysis')
