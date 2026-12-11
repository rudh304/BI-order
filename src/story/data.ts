import raw from '../data/story.json'
import type { Story } from './types'

export const story = raw as unknown as Story

export const getStation = (n: number) => story.stations.find((s) => s.n === n)

const ALL_STEPS = [
  { key: 'pre', label: 'قبل أن تقرئي', short: 'قبل القراءة' },
  { key: 'scene', label: 'المشهد', short: 'المشهد' },
  { key: 'file', label: 'ملف المدير', short: 'الملف' },
  { key: 'lab', label: 'المعمل', short: 'المعمل' },
  { key: 'gate', label: 'اعتماد رغد', short: 'الاعتماد' },
] as const
export type StepKey = (typeof ALL_STEPS)[number]['key']
export type Step = (typeof ALL_STEPS)[number]

// خطوات المحطة بترتيب DESIGN.md؛ «المعمل» فقط إن كان للمحطة معمل
export const stepsFor = (hasLab: boolean): Step[] => ALL_STEPS.filter((s) => s.key !== 'lab' || hasLab)
