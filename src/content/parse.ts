// محلل ماركداون content/chN.md. يعمل وقت البناء فقط (scripts/build-content.ts).
// أي سطر لا يعرف نوعه يوقف البناء بدل أن يُسقط محتوى بصمت.
import type { Block, Chapter, FlowBlock, ListBlock, ListItem, NoteBlock, NoteKind, Section, TableBlock } from './types'

const TAG_RE = /^\[(تسلسل|مقارنة|شجرة|فخ|مذاكرة|نقاش|رابط)\]\s*(.*)$/
const NOTE_KINDS: Record<string, NoteKind> = { 'فخ': 'trap', 'مذاكرة': 'study', 'نقاش': 'discuss', 'رابط': 'link' }
const VARIANTS: Record<string, 'seq' | 'compare' | 'tree'> = { 'تسلسل': 'seq', 'مقارنة': 'compare', 'شجرة': 'tree' }
const PAGES_RE = /\s*\(ص(\d+)(?:[–-](\d+))?\)\s*$/

export const isSeparatorRow = (line: string) => /^\s*\|(\s*:?-{3,}:?\s*\|)+\s*$/.test(line)

export function splitRow(line: string): string[] {
  const s = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  return s.split('|').map((c) => c.trim())
}

// إصلاح ** المقطوعة بعد تقسيم السطر عند الأسهم
function fixBold(s: string): string {
  const count = s.split('**').length - 1
  if (count % 2 === 0) return s.trim()
  const t = s.trim()
  if (t.startsWith('**')) return t.slice(2).trim()
  const i = t.lastIndexOf('**')
  return (t.slice(0, i) + t.slice(i + 2)).trim()
}

export function parseFlow(text: string): FlowBlock {
  const segs = text.split(/\s*←\s*/)
  const flow: FlowBlock = { t: 'flow', steps: [] }
  const first = segs[0].match(/^(.*:)\s+(.*)$/)
  if (first) {
    flow.intro = first[1].trim()
    segs[0] = first[2]
  }
  const last = segs[segs.length - 1].trim().match(/^(\([^)]*\))\.?\s*(.*)$/)
  if (last) {
    segs.pop()
    flow.loop = last[1]
    if (last[2]) flow.tail = last[2].trim()
  }
  flow.steps = segs.map((s) => fixBold(s).replace(/^\d+\.\s+/, ''))
  if (flow.steps.length < 2) throw new Error(`تسلسل بأقل من خطوتين: ${text}`)
  return flow
}

interface Frame {
  indent: number
  list: ListBlock
}

export function parseChapter(n: number, src: string): Chapter {
  const lines = src.replace(/\r/g, '').split('\n')
  if (!lines[0].startsWith('# ')) throw new Error(`ch${n}.md:1: السطر الأول ليس عنوان الفصل`)
  const chapter: Chapter = { n, title: lines[0].slice(2).trim(), titleEn: lines[1].trim(), intro: [], sections: [] }

  let root: Block[] = chapter.intro
  let stack: Frame[] = []
  let table: TableBlock | null = null
  let tableHeadPending = false
  let blank = false
  let pending: { variant: 'seq' | 'compare' | 'tree'; caption?: string } | null = null
  let tableCount = 0
  let ln = 0

  const fail = (msg: string): never => {
    throw new Error(`ch${n}.md:${ln + 1}: ${msg}\n  ${lines[ln]}`)
  }
  const lastItem = (): ListItem => {
    const f = stack[stack.length - 1]
    return f.list.items[f.list.items.length - 1]
  }
  const takePending = (b: ListBlock | TableBlock) => {
    if (!pending) return
    if (b.t === 'list' && pending.variant === 'compare') fail('[مقارنة] على قائمة')
    if (b.t === 'table' && pending.variant === 'seq') fail('[تسلسل] على جدول')
    b.variant = pending.variant as never
    if (pending.caption) b.caption = pending.caption
    pending = null
  }
  // الحاوية لسطر ليس بندًا: داخل آخر بند إن كان أعمق منه، وإلا في جسم القسم
  const containerFor = (indent: number): Block[] => {
    if (indent === 0) {
      stack = []
      return root
    }
    while (stack.length && stack[stack.length - 1].indent >= indent) stack.pop()
    return stack.length ? lastItem().children : root
  }
  const closeTable = () => {
    if (!table) return
    if (tableHeadPending) fail('جدول بلا صفوف')
    if (!table.variant && table.head.length >= 6 && table.rows.every((r) => r.slice(1).every((c) => c.length <= 3)))
      table.variant = 'grid'
    table = null
  }
  const push = (into: Block[], b: Block) => {
    if (pending && b.t !== 'list' && b.t !== 'table') fail('وسم بلا قائمة أو جدول بعده')
    into.push(b)
  }

  const tagBlock = (name: string, rest: string): Block | null => {
    if (NOTE_KINDS[name]) {
      if (!rest) fail(`[${name}] بلا نص`)
      return { t: 'note', kind: NOTE_KINDS[name], text: rest } as NoteBlock
    }
    if (rest.includes('←')) return parseFlow(rest)
    pending = { variant: VARIANTS[name], caption: rest || undefined }
    return null
  }

  for (ln = 2; ln < lines.length; ln++) {
    const line = lines[ln]
    if (!line.trim()) {
      blank = true
      closeTable()
      continue
    }
    const indent = line.match(/^ */)![0].length
    const body = line.trim()

    // جدول
    if (body.startsWith('|')) {
      if (table) {
        if (tableHeadPending) {
          if (!isSeparatorRow(line)) fail('جدول بلا سطر فاصل بعد الرأس')
          tableHeadPending = false
          continue
        }
        const cells = splitRow(line)
        if (cells.length !== table.head.length) fail(`عدد الخلايا ${cells.length} لا يطابق الرأس ${table.head.length}`)
        table.rows.push(cells)
        continue
      }
      table = { t: 'table', id: `c${n}t${++tableCount}`, head: splitRow(line), rows: [] }
      tableHeadPending = true
      takePending(table)
      // جدول ملاصق لبند (بلا سطر فارغ) يتبع البند
      const into = stack.length && !blank ? lastItem().children : containerFor(0)
      into.push(table)
      blank = false
      continue
    }
    closeTable()

    // عنوان
    const h = body.match(/^(#{1,3}) (.*)$/)
    if (h && indent === 0) {
      if (pending) fail('وسم بلا هدف قبل العنوان')
      stack = []
      const level = h[1].length as 1 | 2 | 3
      let title = h[2].trim()
      const pm = title.match(PAGES_RE)
      if (!pm) fail('عنوان بلا (ص)')
      const pages: [number, number] = [Number(pm![1]), Number(pm![2] ?? pm![1])]
      const pageLabel = pm![0].trim().slice(1, -1)
      title = title.replace(PAGES_RE, '')
      const nm = title.match(/^(\d+\.\d+)\s+(.*)$/)
      const k = chapter.sections.length + 1
      const sec: Section = {
        // بلا رقم: بادئة مختلفة حتى لا يصطدم ترتيبه بقسم مرقم (s-1-4 هو 1.4 دائمًا)
        id: nm ? `s-${nm[1].replace('.', '-')}` : `s-${n}-u${k}`,
        level,
        num: nm?.[1],
        title: nm ? nm[2] : title,
        pages,
        pageLabel,
        blocks: [],
      }
      if (chapter.sections.some((s) => s.id === sec.id)) fail(`معرّف قسم مكرر ${sec.id}`)
      chapter.sections.push(sec)
      root = sec.blocks
      blank = false
      continue
    }

    // بند قائمة
    const li = line.match(/^( *)(-|\d+\.) (.*)$/)
    if (li) {
      const ordered = li[2] !== '-'
      if (blank && indent === 0) stack = [] // سطر فارغ ثم بند جديد = قائمة جديدة
      while (stack.length && stack[stack.length - 1].indent > indent) stack.pop()
      let top = stack[stack.length - 1]
      if (top && top.indent === indent && top.list.ordered !== ordered) {
        stack.pop()
        top = stack[stack.length - 1]
      }
      if (!top || top.indent !== indent) {
        if (indent > 0 && !stack.length) fail('بند متداخل بلا أب')
        const list: ListBlock = { t: 'list', ordered, items: [] }
        takePending(list)
        const into = stack.length ? lastItem().children : root
        into.push(list)
        stack.push({ indent, list })
        top = stack[stack.length - 1]
      }
      const item: ListItem = { text: li[3].trim(), children: [] }
      if (ordered) item.n = parseInt(li[2], 10)
      const tm = item.text.match(TAG_RE)
      if (tm) {
        const b = tagBlock(tm[1], tm[2].trim())
        if (!b) fail('وسم بنية داخل بند بلا محتوى')
        item.text = ''
        item.children.push(b!)
      }
      top.list.items.push(item)
      blank = false
      continue
    }

    // وسم في سطر مستقل
    const tm = body.match(TAG_RE)
    if (tm) {
      const into = containerFor(indent)
      if (pending) fail('وسمان متتاليان بلا هدف')
      const b = tagBlock(tm[1], tm[2].trim())
      if (b) push(into, b)
      blank = false
      continue
    }

    // فقرة
    push(containerFor(indent), { t: 'p', text: body })
    blank = false
  }
  closeTable()
  if (pending) fail('وسم في آخر الملف بلا هدف')
  return chapter
}

// أدق قسم يحتوي الصفحة (الأضيق نطاقًا)
export function sectionForPage(chapters: Chapter[], page: number, ch?: number): { ch: Chapter; sec: Section } | null {
  let best: { ch: Chapter; sec: Section } | null = null
  for (const c of chapters) {
    if (ch && c.n !== ch) continue
    for (const s of c.sections) {
      if (page < s.pages[0] || page > s.pages[1]) continue
      if (!best || s.pages[1] - s.pages[0] < best.sec.pages[1] - best.sec.pages[0]) best = { ch: c, sec: s }
    }
  }
  return best
}

const plain = (s: string) => s.replace(/\*\*/g, '')

// يحل هدف كل [رابط]: رقم قسم، ثم صفحة، ثم عنوان قسم مذكور في النص
export function resolveLinks(chapters: Chapter[]) {
  const visit = (blocks: Block[]) => {
    for (const b of blocks) {
      if (b.t === 'list') b.items.forEach((it) => visit(it.children))
      if (b.t !== 'note' || b.kind !== 'link') continue
      let hit: { ch: Chapter; sec: Section } | null = null
      const num = b.text.match(/\b(\d)\.(\d+)\b/)
      if (num) {
        const c = chapters.find((x) => x.n === Number(num[1]))
        const s = c?.sections.find((x) => x.num === `${num[1]}.${num[2]}`)
        if (c && s) hit = { ch: c, sec: s }
      }
      const pg = !hit && b.text.match(/ص(\d+)/)
      if (pg) hit = sectionForPage(chapters, Number(pg[1]))
      if (!hit)
        for (const c of chapters)
          for (const s of c.sections) if (!hit && s.title.length > 3 && b.text.includes(plain(s.title))) hit = { ch: c, sec: s }
      if (!hit) throw new Error(`[رابط] بلا قسم يمكن الوصول إليه: ${b.text}`)
      b.target = { href: `/manager/${hit.ch.n}#${hit.sec.id}`, label: `${hit.sec.num ?? ''} ${plain(hit.sec.title)}`.trim() }
    }
  }
  for (const c of chapters) {
    visit(c.intro)
    c.sections.forEach((s) => visit(s.blocks))
  }
}
