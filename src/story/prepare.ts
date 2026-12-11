// تحليل STORY.md وخريطة الرحلة من DESIGN.md وقت البناء. يفشل عند أي سطر أداة يشير لقسم غير موجود.
import type { Chapter } from '../content/types'
import type { Closing, Footer, MapRow, Segment, Station, Story, ToolRef } from './types'

const REF_GROUP = /\((\d\.\d+(?:،\s*\d\.\d+)*)\)/g

export function toolRefs(tool: string, chapters: Chapter[]): ToolRef[] {
  const refs: ToolRef[] = []
  for (const g of tool.matchAll(REF_GROUP))
    for (const num of g[1].split(/،\s*/)) {
      const ch = Number(num.split('.')[0])
      const id = `s-${num.replace('.', '-')}`
      if (!chapters.find((c) => c.n === ch)?.sections.some((s) => s.id === id))
        throw new Error(`STORY.md: سطر الأداة يشير إلى ${num} وليس في الفصل ${ch} قسم ${id}\n  ${tool}`)
      refs.push({ num, ch, id })
    }
  if (!refs.length) throw new Error(`STORY.md: سطر أداة بلا رقم قسم\n  ${tool}`)
  return refs
}

function blocks(md: string) {
  const out: { head: string; lines: string[] }[] = []
  for (const line of md.replace(/\r/g, '').split('\n')) {
    if (line.startsWith('## ')) out.push({ head: line.slice(3).trim(), lines: [] })
    else if (out.length && line.trim()) out[out.length - 1].lines.push(line)
  }
  return out
}

const quote = (l: string) => l.replace(/^>\s?/, '').trim()

export function parseStory(md: string, design: string, chapters: Chapter[]): Story {
  const bs = blocks(md)
  const opening = bs.find((b) => b.head === 'البداية')
  if (!opening) throw new Error('STORY.md: لا يوجد قسم «البداية»')

  const stations: Station[] = []
  for (const b of bs) {
    const m = b.head.match(/^المحطة (\d) · (.+) \((.+)\)$/)
    if (!m) continue
    const segments: Segment[] = []
    for (const l of b.lines) {
      const item = l.match(/^\d+\.\s+(.+)$/)
      const tool = l.match(/^\s+الأداة:\s+(.+)$/)
      if (item) segments.push({ text: item[1].trim(), tool: '', refs: [] })
      else if (tool && segments.length) {
        segments[segments.length - 1].tool = tool[1].trim()
        segments[segments.length - 1].refs = toolRefs(tool[1], chapters)
      } else throw new Error(`STORY.md (${b.head}): سطر غير مفهوم\n  ${l}`)
    }
    if (segments.some((s) => !s.tool)) throw new Error(`STORY.md (${b.head}): مقطع بلا سطر «الأداة»`)
    stations.push({ n: Number(m[1]), title: m[2], chapterLabel: m[3], segments })
  }
  stations.forEach((s, i) => {
    if (s.n !== i + 1) throw new Error(`STORY.md: المحطات ليست بالترتيب (${s.n})`)
  })

  const cb = bs.find((b) => b.head.startsWith('الختام'))
  if (!cb) throw new Error('STORY.md: لا يوجد «الختام»')
  const cm = cb.head.match(/^(الختام · .+?) \((.+)\)$/)!
  const ql = cb.lines.filter((l) => l.startsWith('>')).map(quote)
  const ti = ql.findIndex((l) => l.startsWith('الأداة:'))
  const tool = ql[ti].replace(/^الأداة:\s+/, '')
  const closing: Closing = {
    title: cm[1],
    chapterLabel: cm[2],
    lines: ql.slice(0, ti),
    tool,
    refs: toolRefs(tool, chapters),
    after: ql.slice(ti + 1),
    button: cb.lines.find((l) => l.startsWith('زر:'))?.match(/«(.+)»/)?.[1] ?? '',
  }

  return {
    opening: opening.lines.filter((l) => l.startsWith('>')).map(quote),
    stations,
    closing,
    ...parseMap(design),
    footer: parseFooter(design),
  }
}

// جدول «خريطة الرحلة» وسطر ما تحته من DESIGN.md
export function parseMap(design: string): { map: MapRow[]; mapNote: string } {
  const lines = design.replace(/\r/g, '').split('\n')
  const start = lines.findIndex((l) => l.startsWith('## خريطة الرحلة'))
  if (start < 0) throw new Error('DESIGN.md: لا يوجد قسم «خريطة الرحلة»')
  const map: MapRow[] = []
  let mapNote = ''
  for (const l of lines.slice(start + 1)) {
    if (l.startsWith('## ')) break
    if (l.startsWith('|')) {
      const c = l.split('|').slice(1, -1).map((x) => x.trim())
      if (c[0] === 'المحطة' || /^-+$/.test(c[0])) continue
      map.push({ label: c[0], chapter: c[1], question: c[2], color: c[3] })
    }
    const note = l.match(/^تحت الخريطة سطر:\s*«(.+)»/)
    if (note) mapNote = note[1]
  }
  if (map.length !== 7) throw new Error(`DESIGN.md: خريطة الرحلة فيها ${map.length} صفوف بدل 7`)
  return { map, mapNote }
}

// «التذييل» من DESIGN.md: البيت وقائله، والدعاء، والاسم، ورابطا X وLinkedIn
export function parseFooter(design: string): Footer {
  const sec = design.replace(/\r/g, '').split('## التذييل')[1]
  if (!sec) throw new Error('DESIGN.md: لا يوجد قسم «التذييل»')
  const quoted = sec
    .split('\n')
    .filter((l) => l.startsWith('>'))
    .map((l) => l.replace(/^>\s?/, '').trim())
  // البيت قبل «— القائل»، والدعاء بعده
  const pi = quoted.findIndex((l) => l.startsWith('—'))
  const poet = quoted[pi]
  const verse = quoted.slice(0, pi)
  const dua = quoted[pi + 1]
  const name = sec.match(/و«([^»]+)»/)?.[1]
  const x = sec.match(/X \((https:\/\/x\.com\/[^)\s]+)\)/)?.[1]
  const linkedin = sec.match(/LinkedIn \((https:\/\/www\.linkedin\.com\/[^)\s]+)\)/)?.[1]
  if (pi < 0 || verse.length !== 2 || !dua || !name || !x || !linkedin)
    throw new Error('DESIGN.md: «التذييل» ناقص (البيت، القائل، الدعاء، الاسم، الرابطان)')
  return { verse: verse as [string, string], poet: poet.replace(/^—\s*/, ''), dua, name, x, linkedin }
}
