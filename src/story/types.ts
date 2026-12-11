// القصة بعد تحليل STORY.md (والخريطة من DESIGN.md) وقت البناء. النصوص حرفية.

export interface ToolRef {
  num: string // «1.9»
  ch: number
  id: string // s-1-9
}

export interface Segment {
  text: string
  tool: string // نص سطر «الأداة» بعد «الأداة: » كما هو
  refs: ToolRef[]
}

export interface Station {
  n: number
  title: string // «سارة تطلب لاتيه»
  chapterLabel: string // «الفصل الأول»
  segments: Segment[]
}

export interface Closing {
  title: string
  chapterLabel: string
  lines: string[]
  tool: string
  refs: ToolRef[]
  after: string[] // ما بعد سطر الأداة
  button: string
}

export interface MapRow {
  label: string // «1 · سارة تطلب لاتيه»
  chapter: string
  question: string
  color: string
}

export interface Footer {
  verse: [string, string]
  poet: string
  dua: string
  name: string
  x: string
  linkedin: string
}

export interface Story {
  opening: string[]
  stations: Station[]
  closing: Closing
  map: MapRow[]
  mapNote: string
  footer: Footer
}
