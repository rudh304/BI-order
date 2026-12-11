// الأسئلة بعد تجهيزها وقت البناء: كل سؤال يحمل قسمه (من page) ليُربط به بعد الإجابة

export interface SecRef {
  ch: number
  id: string
  num?: string
  title: string
  pageLabel: string
}

interface Base {
  id: string
  ch: number
  page: number
  l?: number
  q: string
  why: string
  sec: SecRef
}

export interface Mcq extends Base {
  type: 'mcq'
  options: string[] // الصحيح دائمًا أول خيار في الملف
  answer: 0
  wrong?: Record<string, string>
  caseId?: string // لأجزاء القضايا
}

export interface Tf extends Base {
  type: 'tf'
  answer: boolean
}

export interface Order extends Base {
  type: 'order'
  items: string[] // بالترتيب الصحيح
}

export interface Match extends Base {
  type: 'match'
  pairs: [string, string][]
}

export type Item = Mcq | Tf | Order | Match

export interface Case {
  id: string
  type: 'case'
  title: string
  story: string
  parts: Mcq[]
}

export interface Trap {
  text: string
  sec: SecRef
}

export interface ReviewCard {
  id: string
  front: string
  back: { label?: string; text: string }[]
  sec: SecRef
}

