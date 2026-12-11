// npm run check:content
// يقارن ما في content/chN.md بما يظهر فعلًا في صفحة الفصل المرسومة بالمكونات نفسها،
// ويتأكد أن لكل سؤال page قسمًا، وأن صفحات COVERAGE.md لها أقسام. يفشل عند أي نقص.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import { loadChapters } from './build-content'
import { isSeparatorRow, sectionForPage } from '../src/content/parse'
import { ChapterView } from '../src/components/ChapterView'
import type { Chapter } from '../src/content/types'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const errors: string[] = []
const err = (m: string) => errors.push(m)

// ---------- العد من الملف (مستقل عن المحلل: سطرًا سطرًا) ----------
interface Counts {
  h1: number
  h2: number
  h3: number
  items: number
  rows: number
}

function countSource(src: string): Counts {
  const lines = src.replace(/\r/g, '').split('\n')
  const c: Counts = { h1: 0, h2: 0, h3: 0, items: 0, rows: 0 }
  lines.forEach((line, i) => {
    const h = line.match(/^(#{1,3}) /)
    if (h) c[`h${h[1].length}` as 'h1'] += 1
    else if (/^\s*(-|\d+\.) /.test(line)) c.items += 1
    else if (/^\s*\|/.test(line) && !isSeparatorRow(line) && !isSeparatorRow(lines[i + 1] ?? '')) c.rows += 1
  })
  return c
}

// ---------- العد من الصفحة المرسومة ----------
function render(ch: Chapter): string {
  return renderToStaticMarkup(
    <StaticRouter location={`/manager/${ch.n}`}>
      <ChapterView chapter={ch} />
    </StaticRouter>,
  )
}

function countRendered(html: string): Counts {
  const tags = [...html.matchAll(/<(h[1-3])\b[^>]*data-c="h"/g)].map((m) => m[1])
  // عناوين المجموعات (# أولًا…) تُرسم h2 داخل قسم بصنف sec-l1
  const groups = (html.match(/class="sec sec-l1"/g) ?? []).length
  return {
    h1: tags.filter((t) => t === 'h1').length + groups,
    h2: tags.filter((t) => t === 'h2').length - groups,
    h3: tags.filter((t) => t === 'h3').length,
    items: (html.match(/data-c="item"/g) ?? []).length,
    rows: new Set([...html.matchAll(/data-row="([^"]+)"/g)].map((m) => m[1])).size,
  }
}

// ---------- مطابقة النص: كل كلمة في الملف تظهر في الصفحة بعددها على الأقل ----------
const TAGS_RE = /\[(تسلسل|مقارنة|شجرة|فخ|مذاكرة|نقاش|رابط)\]/g
const tokens = (s: string) => s.match(/[\p{L}\p{N}\p{M}]+/gu) ?? []
const bag = (words: string[]) => {
  const m = new Map<string, number>()
  for (const w of words) m.set(w, (m.get(w) ?? 0) + 1)
  return m
}
const decode = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&#39;/g, "'")

function checkWords(n: number, src: string, html: string) {
  const srcText = src
    .replace(/\r/g, '')
    .split('\n')
    .filter((l) => !isSeparatorRow(l))
    .join('\n')
    .replace(TAGS_RE, ' ')
    .replace(/\*\*/g, '')
  // الوسوم السطرية (strong وbdi) لا تفصل الكلمات، والكتلية تفصلها
  const shown = bag(tokens(decode(html.replace(/<\/?(strong|bdi)\b[^>]*>/g, '').replace(/<[^>]+>/g, ' '))))
  const missing: string[] = []
  for (const [w, k] of bag(tokens(srcText))) {
    const have = shown.get(w) ?? 0
    if (have < k) missing.push(`«${w}» ${have}/${k}`)
  }
  if (missing.length) err(`ف${n}: كلمات من الملف لا تظهر في الصفحة بعددها: ${missing.slice(0, 20).join('، ')}${missing.length > 20 ? ' …' : ''}`)
}

// ---------- الأسئلة ----------
interface Q {
  id: string
  ch?: number
  page?: number
  type: string
  parts?: { id: string; ch: number; page: number }[]
}

function checkQuestions(chapters: Chapter[]) {
  const qs = JSON.parse(readFileSync(join(root, 'content', 'questions.json'), 'utf8')) as Q[]
  let n = 0
  const one = (id: string, ch: number | undefined, page: number | undefined) => {
    n += 1
    if (!ch || !page) return err(`سؤال ${id}: بلا ch أو page`)
    if (!sectionForPage(chapters, page, ch)) err(`سؤال ${id}: ص${page} لا تقع في أي قسم من الفصل ${ch}`)
  }
  for (const q of qs) {
    if (q.type === 'case') (q.parts ?? []).forEach((p) => one(p.id, p.ch, p.page))
    else one(q.id, q.ch, q.page)
  }
  return { questions: qs.length, refs: n }
}

// ---------- COVERAGE.md ----------
function checkCoverage(chapters: Chapter[]) {
  const lines = readFileSync(join(root, 'content', 'COVERAGE.md'), 'utf8').replace(/\r/g, '').split('\n')
  let pages = 0
  for (const line of lines) {
    const m = line.match(/^\|\s*(\d+)\s*\|\s*(\d)\s*\|\s*(.+?)\s*\|\s*$/)
    if (!m) continue
    pages += 1
    const [page, chN, where] = [Number(m[1]), Number(m[2]), m[3]]
    if (where.startsWith('—')) continue
    const ch = chapters.find((c) => c.n === chN)!
    for (const seg of where.split(' / ')) {
      const sm = seg.match(/^ف(\d) · (.*)$/)
      if (!sm) {
        err(`COVERAGE ص${page}: صيغة غير مفهومة «${seg}»`)
        continue
      }
      const c = chapters.find((x) => x.n === Number(sm[1]))!
      const label = sm[2]
      if (label.startsWith('رأس الفصل')) {
        const intro = JSON.stringify(c.intro)
        if (!new RegExp(`ص${page}\\D`).test(intro)) err(`COVERAGE ص${page}: لا تظهر في رأس الفصل ${c.n}`)
        continue
      }
      const num = label.match(/^(\d+\.\d+)\s/)
      const ok = num
        ? c.sections.some((s) => s.num === num[1])
        : c.sections.some((s) => s.title.replace(/\*\*/g, '').startsWith(label.trim()) || label.trim().startsWith(s.title.slice(0, 40)))
      if (!ok) err(`COVERAGE ص${page}: القسم «${label}» غير موجود في الفصل ${c.n}`)
    }
    if (!where.includes('رأس الفصل') && !sectionForPage([ch], page)) err(`COVERAGE ص${page}: لا يقع في نطاق أي قسم من الفصل ${chN}`)
  }
  return pages
}

// ---------- التشغيل ----------
const chapters = loadChapters()
const table: string[] = []
const fmt = (c: Counts) => [c.h2, c.h1 - 1 + c.h3, c.items, c.rows]
let total = { src: [0, 0, 0, 0], site: [0, 0, 0, 0] }

for (const ch of chapters) {
  const src = readFileSync(join(root, 'content', `ch${ch.n}.md`), 'utf8')
  const s = countSource(src)
  const html = render(ch)
  const r = countRendered(html)
  for (const k of ['h1', 'h2', 'h3', 'items', 'rows'] as const)
    if (s[k] !== r[k]) err(`ف${ch.n}: ${k} في الملف ${s[k]} وفي الموقع ${r[k]}`)
  checkWords(ch.n, src, html)
  const a = fmt(s)
  const b = fmt(r)
  total = { src: total.src.map((x, i) => x + a[i]), site: total.site.map((x, i) => x + b[i]) }
  const cell = (i: number) => `${a[i]} / ${b[i]}${a[i] === b[i] ? ' ✓' : ' ✗'}`
  table.push(`| ${ch.n} | ${cell(0)} | ${cell(1)} | ${cell(2)} | ${cell(3)} |`)
}
const cellT = (i: number) => `${total.src[i]} / ${total.site[i]}${total.src[i] === total.site[i] ? ' ✓' : ' ✗'}`
table.push(`| المجموع | ${cellT(0)} | ${cellT(1)} | ${cellT(2)} | ${cellT(3)} |`)

const q = checkQuestions(chapters)
const cov = checkCoverage(chapters)

console.log('\n(الملف / الموقع)')
console.log('| الفصل | أقسام (##) | عناوين فرعية (# و###) | بنود | صفوف جداول |')
console.log('|---|---|---|---|---|')
table.forEach((l) => console.log(l))
console.log(`\nالأسئلة: ${q.questions} سؤالًا، ${q.refs} مرجع صفحة (مع أجزاء القضايا)`)
console.log(`COVERAGE.md: ${cov} صفحة`)

if (errors.length) {
  console.error(`\n✗ ${errors.length} مشكلة:`)
  errors.forEach((e) => console.error('  - ' + e))
  process.exit(1)
}
console.log('\n✓ check:content نجح: كل العناوين والبنود والصفوف والكلمات ظاهرة، وكل page له قسم.')
