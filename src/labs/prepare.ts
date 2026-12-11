// بيانات المعامل وقت البناء. لا نص منهج يُكتب هنا: التعريفات تُقتطف من content/، وجدول القرار والبرمجة الخطية
// من نص ص37 وص40 كما حُلّل، وأرقام المقهى من STORY.md، وعناوين المعامل وبطاقات ETL من DESIGN.md.
// أي شيء لا يُعثر عليه يوقف البناء.
import type { Block, Chapter, TableBlock } from '../content/types'

export interface Quote {
  text: string
  ch: number
  id: string
}

const plain = (s: string) => s.replace(/\*\*/g, '')

function findInSection(chapters: Chapter[], ch: number, id: string) {
  const sec = chapters.find((c) => c.n === ch)?.sections.find((s) => s.id === id)
  if (!sec) throw new Error(`المعامل: لا يوجد القسم ${id} في الفصل ${ch}`)
  return sec
}

function eachBlock(blocks: Block[], fn: (b: Block, itemText?: string) => void) {
  for (const b of blocks) {
    fn(b)
    if (b.t === 'list')
      for (const it of b.items) {
        fn({ t: 'p', text: it.text }, it.text)
        eachBlock(it.children, fn)
      }
  }
}

// نص فقرة أو بند يبدأ بـkey (بعد حذف **)
export function quote(chapters: Chapter[], ch: number, id: string, key: string): Quote {
  let hit: string | null = null
  eachBlock(findInSection(chapters, ch, id).blocks, (b) => {
    if (!hit && b.t === 'p' && plain(b.text).startsWith(key)) hit = b.text
  })
  if (!hit) throw new Error(`المعامل: لا يوجد في ${id} نص يبدأ بـ«${key}»`)
  return { text: hit, ch, id }
}

function tableIn(chapters: Chapter[], ch: number, id: string, pick: (t: TableBlock) => boolean): TableBlock {
  let hit: TableBlock | null = null
  eachBlock(findInSection(chapters, ch, id).blocks, (b) => {
    if (!hit && b.t === 'table' && pick(b)) hit = b
  })
  if (!hit) throw new Error(`المعامل: لا يوجد الجدول المطلوب في ${id}`)
  return hit
}

// صف جدول يحتوي key في إحدى خلاياه
function rowWith(t: TableBlock, key: string): string[] {
  const r = t.rows.find((row) => row.some((c) => plain(c).includes(key)))
  if (!r) throw new Error(`المعامل: لا يوجد صف فيه «${key}»`)
  return r
}

const boldPart = (cell: string) => cell.match(/\*\*([^*]+)\*\*/)?.[1] ?? plain(cell)

// ---------- DESIGN.md: جدول «المعامل» ----------
export interface LabRow {
  title: string
  chapters: string
  idea: string
}

export function parseLabsTable(design: string): LabRow[] {
  const lines = design.replace(/\r/g, '').split('\n')
  const start = lines.findIndex((l) => l.startsWith('## المعامل'))
  if (start < 0) throw new Error('DESIGN.md: لا يوجد قسم «المعامل»')
  const rows: LabRow[] = []
  for (const l of lines.slice(start + 1)) {
    if (l.startsWith('## ')) break
    if (!l.startsWith('|')) continue
    const c = l.split('|').slice(1, -1).map((x) => x.trim())
    if (c[0] === 'المعمل' || /^-+$/.test(c[0])) continue
    rows.push({ title: plain(c[0]), chapters: c[1], idea: c[2] })
  }
  if (rows.length !== 7) throw new Error(`DESIGN.md: جدول المعامل فيه ${rows.length} صفوف بدل 7`)
  return rows
}

// ---------- STORY.md: أرقام «مثال المقهى» ----------
function cafeNumbers(story: string) {
  const sec = story.replace(/\r/g, '').split('## أرقام «مثال المقهى»')[1]
  if (!sec) throw new Error('STORY.md: لا يوجد قسم أرقام «مثال المقهى»')
  const need = (re: RegExp, what: string) => {
    const m = sec.match(re)
    if (!m) throw new Error(`STORY.md: لم أجد ${what}`)
    return m.slice(1).map(Number)
  }
  const [price, cost, fixed] = need(/سعر الكوب (\d+) ريال · تكلفة الكوب (\d+) ريال · التكاليف الثابتة اليومية (\d+) ريال/, 'أرقام ماذا لو')
  const [breakEven] = need(/= (\d+) كوب يوميًا/, 'نقطة التعادل')
  const [rows] = need(/جدول متسخ: (\d+) صفوف/, 'عدد صفوف الجدول المتسخ')
  const [invoices, latte, croissantWithLatte] = need(/(\d+) فواتير، اللاتيه في (\d+) منها، والكرواسون مع اللاتيه في (\d+)/, 'أرقام سلة الزبون')
  // رحلة الطلب: الأسئلة الستة وتلميح كل فئة كما في STORY.md
  const hint = sec.match(/فرز الأسئلة \((OLTP): ([^·]+?) · (OLAP): ([^)]+)\)/)
  if (!hint) throw new Error('STORY.md: لم أجد تلميح فرز «رحلة الطلب»')
  const questions = [...sec.matchAll(/^\s+- «(.+)» ← (OLTP|OLAP)\s*$/gm)].map((m) => ({ text: m[1], sys: m[2] as 'OLTP' | 'OLAP' }))
  if (questions.length !== 6) throw new Error(`STORY.md: أسئلة فرز «رحلة الطلب» ${questions.length} بدل 6`)
  return {
    whatIf: { price, cost, fixed, breakEven },
    dirtyRows: rows,
    basket: { invoices, latte, croissantWithLatte },
    journey: { questions, hints: { [hint[1]]: hint[2].trim(), [hint[3]]: hint[4].trim() } as Record<'OLTP' | 'OLAP', string> },
  }
}

export function prepareLabs(chapters: Chapter[], design: string, story: string, stations: { n: number; segments: { text: string; tool: string }[] }[]) {
  const rows = parseLabsTable(design)
  const cafe = cafeNumbers(story)

  // 1. رحلة الطلب: المحطات من نص DESIGN.md، وتعريف كل محطة من content/
  const journeyIdea = rows[0].idea
  const chain = journeyIdea.match(/طلب سارة يتحرك: ([^.]+)\./)?.[1]
  if (!chain) throw new Error('DESIGN.md: لم أجد سلسلة «رحلة الطلب»')
  const stopLabels = chain.split(/\s*←\s*/)
  const stopQuotes = [
    quote(chapters, 1, 's-1-9', 'OLTP online transaction processing'),
    quote(chapters, 2, 's-2-6', 'ETL = Extract Transform Load'),
    quote(chapters, 2, 's-2-2', '"مستودع مادي'),
    quote(chapters, 2, 's-2-7', 'متجر البيانات أو سوق البيانات Data Mart'),
    quote(chapters, 1, 's-1-9', 'OLAP online analytical processing'),
  ]
  if (stopLabels.length !== stopQuotes.length) throw new Error(`DESIGN.md: «رحلة الطلب» فيها ${stopLabels.length} محطات بدل ${stopQuotes.length}`)
  const bins = [...journeyIdea.matchAll(/«(OLTP: [^»]+|OLAP: [^»]+)»/g)].map((m) => m[1])
  if (bins.length !== 2) throw new Error('DESIGN.md: لم أجد فئتي الفرز في «رحلة الطلب»')
  // الشرح بعد كل إجابة: صف «Who bought / How many» من جدول المقارنة في 1.9
  const compare = tableIn(chapters, 1, 's-1-9', (t) => t.variant === 'compare')
  const who = compare.rows.find((r) => r[0].includes('Who'))
  if (!who) throw new Error('المعامل: لا يوجد صف Who bought في جدول 1.9')
  const journey = {
    stops: stopLabels.map((label, i) => ({ label, quote: stopQuotes[i] })),
    bins,
    questions: cafe.journey.questions,
    hints: cafe.journey.hints,
    examples: { OLTP: who[0], OLAP: who[1] },
  }

  // 2. رتبي ETL: البطاقات من DESIGN.md، والمراحل وشرحها من 2.6
  const cards = rows[1].idea.match(/بطاقات عمليات \(([^)]+)\)/)?.[1].split(/،\s*/)
  if (!cards) throw new Error('DESIGN.md: لم أجد بطاقات «رتبي ETL»')
  const ETL_KEY: Record<string, 'E' | 'T' | 'L'> = {
    'سحب من التطبيق': 'E', // استرجاع البيانات من مصادر متعددة
    'توحيد التاريخ': 'T', // تحويل البيانات إلى تنسيق متناسق
    'ضم الفروع': 'T', // ضم البيانات من مصدرين أو أكثر = تحويل
    'نقل للمستودع': 'L', // ترحيل البيانات إلى مخزن بيانات جديد
  }
  for (const c of cards) if (!ETL_KEY[c]) throw new Error(`رتبي ETL: البطاقة «${c}» بلا مرحلة معروفة`)
  const etl = {
    cards: cards.map((text) => ({ text, stage: ETL_KEY[text] })),
    stages: [
      { key: 'E', label: 'الاستخراج Extract', quote: quote(chapters, 2, 's-2-6', 'استخراج:') },
      { key: 'T', label: 'التحويل Transform', quote: quote(chapters, 2, 's-2-6', 'تحويل:') },
      { key: 'L', label: 'التحميل Load', quote: quote(chapters, 2, 's-2-6', 'تحميل:') },
    ],
    joinQuote: { text: rowWith(tableIn(chapters, 2, 's-2-6', (t) => t.head[0] === 'الخطوة'), 'ضم البيانات من مصدرين أو أكثر')[1].split('. ')[0], ch: 2, id: 's-2-6' },
  }

  // 3. جدول متسخ: الخيارات من 3.5 (المهام الأربع) و3.3 (الخصائص التسع)، والشرح من 3.3 و3.6
  const readiness = tableIn(chapters, 3, 's-3-3', (t) => t.head.includes('الخاصية'))
  const props = readiness.rows.map((r) => boldPart(r[1]))
  const tasks = ['توحيد البيانات', 'تنظيف البيانات', 'تحويل البيانات', 'تقليل البيانات']
  const tasksTable = tableIn(chapters, 3, 's-3-6', (t) => t.head[0] === 'المهمة الرئيسية')
  for (const t of tasks) if (!tasksTable.rows.some((r) => plain(r[0]).includes(t))) throw new Error(`المعامل: المهمة ${t} ليست في 3.6`)
  const propRow = (name: string) => {
    const r = readiness.rows.find((x) => boldPart(x[1]) === name)
    if (!r) throw new Error(`المعامل: الخاصية ${name} ليست في 3.3`)
    return { text: `${r[1]}: ${r[2]}`, ch: 3, id: 's-3-3' }
  }
  const taskRow = (key: string) => {
    const r = rowWith(tasksTable, key)
    return { text: `${r[1]}: ${r[2]}`, ch: 3, id: 's-3-6' }
  }
  const dedupe = findInSection(chapters, 3, 's-3-5')
  let dedupeText = ''
  eachBlock(dedupe.blocks, (b) => {
    const m = b.t === 'p' && b.text.match(/\*\*تنظيف\*\* \(([^)]*إزالة التكرارات[^)]*)\)/)
    if (m && !dedupeText) dedupeText = `**تنظيف** (${m[1]})`
  })
  if (!dedupeText) throw new Error('المعامل: لم أجد «إزالة التكرارات» في 3.5')
  const dirty = {
    rows: cafe.dirtyRows,
    tasks,
    props,
    flaws: {
      missing: { accept: ['تنظيف البيانات', props.find((p) => p.startsWith('ثراء'))!], quotes: [taskRow('القيم المفقودة'), propRow(props.find((p) => p.startsWith('ثراء'))!)] },
      outlier: { accept: ['تنظيف البيانات', 'صلاحية البيانات'], quotes: [taskRow('الضوضاء'), propRow('صلاحية البيانات')] },
      format: { accept: ['اتساق البيانات'], quotes: [propRow('اتساق البيانات')] },
      validity: { accept: ['صلاحية البيانات'], quotes: [propRow('صلاحية البيانات')] },
      duplicate: { accept: ['تنظيف البيانات'], quotes: [{ text: dedupeText, ch: 3, id: 's-3-5' }] },
    },
  }

  // 4. سلة الزبون: الأرقام من STORY.md، والفئات وأمثلتها من جدول 4.5، ومقطعا المحطة 4 حرفيًا
  const patterns = tableIn(chapters, 4, 's-4-5', (t) => t.head[0] === 'النمط')
  const kinds = patterns.rows.map((r) => ({ label: boldPart(r[0]), example: r[2] }))
  const st4 = stations.find((s) => s.n === 4)!
  const storyExamples = st4.segments
    .map((s) => ({ text: s.text, label: kinds.find((k) => plain(s.tool).startsWith(k.label))?.label }))
    .filter((x): x is { text: string; label: string } => !!x.label)
  const basket = { ...cafe.basket, kinds, storyExamples }

  // 5. جدول القرار: جدول ص37 كما حُلّل في 6.4
  const dt = tableIn(chapters, 6, 's-6-4', (t) => t.variant === 'grid')
  const ci = dt.rows.findIndex((r) => plain(r[0]) === 'Conditions')
  const ai = dt.rows.findIndex((r) => plain(r[0]) === 'Actions')
  if (ci < 0 || ai < 0) throw new Error('المعامل: جدول القرار بلا Conditions أو Actions')
  const decision = {
    rules: dt.head.slice(1),
    conditions: dt.rows.slice(ci + 1, ai).map((r) => ({ label: r[0], values: r.slice(1) })),
    actions: dt.rows.slice(ai + 1).map((r) => ({ label: r[0], marks: r.slice(1).map((x) => x === 'X') })),
  }

  // 6. البرمجة الخطية: المثال المحلول في ص40 من نص 6.6
  let lpText = ''
  eachBlock(findInSection(chapters, 6, 's-6-6').blocks, (b) => {
    if (b.t === 'p') lpText += plain(b.text) + '\n'
  })
  const lpNeed = (re: RegExp, what: string) => {
    const m = lpText.match(re)
    if (!m) throw new Error(`المعامل: لم أجد ${what} في 6.6`)
    return m
  }
  const z = lpNeed(/Max Z = (\d+)X₁ \+ (\d+)X₂/, 'دالة الهدف')
  const c1 = lpNeed(/(\d+)X₁ \+ (\d+)X₂ ≥ (\d+)/, 'القيد الأول')
  const c2 = lpNeed(/X₁ ≤ (\d+)/, 'قيد X₁')
  const c3 = lpNeed(/X₂ ≤ (\d+)/, 'قيد X₂')
  const pts = [...lpText.matchAll(/([ABC])\(([\d.]+),([\d.]+)\)/g)].map((m) => ({ name: m[1], x1: Number(m[2]), x2: Number(m[3]) }))
  const lp = {
    z: [Number(z[1]), Number(z[2])] as [number, number],
    objective: z[0],
    constraints: [c1[0], c2[0], c3[0]],
    line: { a: Number(c1[1]), b: Number(c1[2]), rhs: Number(c1[3]) },
    x1max: Number(c2[1]),
    x2max: Number(c3[1]),
    points: [...new Map(pts.map((p) => [p.name, p])).values()].sort((a, b) => a.name.localeCompare(b.name)),
  }
  if (lp.points.length !== 3) throw new Error('المعامل: نقاط الرسم A وB وC غير موجودة في 6.6')

  // 7. ماذا لو / البحث عن الهدف: أرقام المقهى من STORY.md، والتعريفان من 6.8 (ثالثًا ورابعًا)
  const sub = (start: string) => {
    const s = chapters.find((c) => c.n === 6)!.sections.find((x) => x.title.startsWith(start))
    if (!s) throw new Error(`المعامل: لا يوجد في الفصل 6 قسم يبدأ بـ«${start}»`)
    return s.id
  }
  const whatIf = {
    ...cafe.whatIf,
    whatIfQuote: quote(chapters, 6, sub('ثالثًا: تحليل ماذا'), 'يقيم الحلول'),
    goalQuote: quote(chapters, 6, sub('رابعًا: البحث عن الهدف'), 'يقوم بحساب'),
  }

  const terms = (refs: [number, string][]) =>
    refs.map(([ch, id]) => {
      const s = findInSection(chapters, ch, id)
      return { ch, id, num: s.num ?? '', title: s.title }
    })

  return {
    rows,
    journey: { ...journey, terms: terms([[1, 's-1-9'], [2, 's-2-6'], [2, 's-2-2'], [2, 's-2-7']]) },
    etl: { ...etl, terms: terms([[2, 's-2-6']]) },
    dirty: { ...dirty, terms: terms([[3, 's-3-3'], [3, 's-3-6']]) },
    basket: { ...basket, terms: terms([[4, 's-4-5']]) },
    decision: { ...decision, terms: terms([[6, 's-6-4']]) },
    lp: { ...lp, terms: terms([[6, 's-6-6']]) },
    whatIf: { ...whatIf, terms: terms([[6, 's-6-8']]) },
  }
}

export type LabsData = ReturnType<typeof prepareLabs>
