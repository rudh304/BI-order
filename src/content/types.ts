// بنية المحتوى بعد تحليل content/ch1–ch6.md وقت البناء

export type NoteKind = 'trap' | 'study' | 'discuss' | 'link'

export interface ListItem {
  n?: number // رقم البند في القوائم المرقمة كما في الملف
  text: string
  children: Block[]
}

export interface ListBlock {
  t: 'list'
  ordered: boolean
  items: ListItem[]
  variant?: 'seq' | 'tree'
  caption?: string
}

export interface TableBlock {
  t: 'table'
  id: string
  head: string[]
  rows: string[][]
  variant?: 'compare' | 'tree' | 'grid'
  caption?: string
}

// [تسلسل] مكتوب في سطر واحد بأسهم ←
export interface FlowBlock {
  t: 'flow'
  intro?: string
  steps: string[]
  loop?: string // سطر يغلق الحلقة، مثل «(تعود إلى 1)»
  tail?: string
}

export interface NoteBlock {
  t: 'note'
  kind: NoteKind
  text: string
  target?: { href: string; label: string } // لـ[رابط]
}

export interface ParaBlock {
  t: 'p'
  text: string
}

export type Block = ParaBlock | ListBlock | TableBlock | FlowBlock | NoteBlock

export interface Section {
  id: string
  level: 1 | 2 | 3
  num?: string
  title: string
  pages: [number, number]
  pageLabel: string // «ص4–6» كما في الملف
  blocks: Block[]
}

export interface Chapter {
  n: number
  title: string
  titleEn: string
  intro: Block[]
  sections: Section[]
}
