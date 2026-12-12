// أيقونات Phosphor: أيقونة لكل قسم (##) من content/icons.json، وأيقونات الواجهة الثابتة.
// prepareIcons يتحقق وقت البناء، ويستخرج مسارات وزن duotone وحده لكل أيقونة مستعملة من ملفات الحزمة،
// فيولّد src/data/icons.tsx خفيفًا بدل استيراد المكتبة بأوزانها الستة.
import type { Chapter } from './types'

// أيقونات الواجهة (المحطات، وأركان قاعة التدريب، والفخ، والرابط)
export const UI_ICONS = {
  stations: ['Coffee', 'Moon', 'ChartBar', 'MagnifyingGlass', 'ChatsCircle', 'Signpost', 'Trophy'],
  corners: {
    mixed: 'Shuffle',
    traps: 'Warning',
    cases: 'Briefcase',
    mistakes: 'ArrowCounterClockwise',
    labs: 'Flask',
    cards: 'Cards',
    night: 'MoonStars',
  },
  trap: 'Warning',
  link: 'LinkSimple',
} as const

// أسماء غير موجودة في المكتبة ← أقرب أيقونة معنًى
export const ICON_FALLBACK: Record<string, string> = {
  Pickaxe: 'Shovel', // 4.1 التنقيب: لا توجد Pickaxe في @phosphor-icons/react، والمجرفة أقرب معنى للحفر
}

export interface IconsFile {
  sections: Record<string, Record<string, string>>
}

// عنصر SVG واحد من وزن duotone: [الوسم، الخصائص]
export type IconPart = [string, Record<string, string>]

// قارئ حزمة Phosphor: ملف كل اسم مصدَّر (ومنها البدائل مثل FileSearch ← FileMagnifyingGlass)، ونص تعريفه
export interface PhosphorSource {
  index: string
  defs: (file: string) => string | null
}

export function fileFor(index: string, name: string): string | null {
  // في قائمة التصدير: «<محلي> as <الاسم>» (المحلي قد يحوي $)
  const esc = (s: string) => s.replace(/\$/g, '\\$')
  const local = index.match(new RegExp(`([\\w$]+) as ${name}(?![\\w$])`))?.[1]
  if (!local) return null
  const imp = [...index.matchAll(/import \{([^}]*)\} from "\.\/csr\/(\w+)\.mjs"/g)].find((m) => new RegExp(`as ${esc(local)}(?![\\w$])`).test(m[1]))
  return imp?.[2] ?? null
}

export function duotoneParts(defs: string): IconPart[] {
  const i = defs.indexOf('"duotone"')
  if (i < 0) return []
  const j = defs.indexOf('\n  [\n', i)
  const block = defs.slice(i, j < 0 ? undefined : j)
  const parts: IconPart[] = []
  for (const m of block.matchAll(/createElement\(\s*"(\w+)",\s*\{([^}]*)\}/g)) {
    const props: Record<string, string> = {}
    for (const p of m[2].matchAll(/(\w+):\s*(?:"([^"]*)"|([0-9.]+))/g)) props[p[1]] = p[2] ?? p[3]
    parts.push([m[1], props])
  }
  return parts
}

// يعيد خريطة معرّف القسم ← اسم الأيقونة، ومسارات كل أيقونة. يفشل عند مفتاح بلا قسم أو اسم غير موجود
export function prepareIcons(file: IconsFile, chapters: Chapter[], src: PhosphorSource) {
  const errors: string[] = []
  const sections: Record<string, string> = {}
  const parts: Record<string, IconPart[]> = {}
  const need = (name: string, where: string) => {
    if (parts[name]) return
    const f = fileFor(src.index, name)
    const defs = f ? src.defs(f) : null
    const p = defs ? duotoneParts(defs) : []
    if (!p.length) errors.push(`${where}: الأيقونة ${name} غير موجودة في @phosphor-icons/react`)
    else parts[name] = p
  }
  for (const [ch, map] of Object.entries(file.sections)) {
    const chapter = chapters.find((c) => c.n === Number(ch))
    if (!chapter) {
      errors.push(`icons.json: الفصل ${ch} غير موجود`)
      continue
    }
    for (const [num, raw] of Object.entries(map)) {
      const sec = chapter.sections.find((s) => s.num === num)
      if (!sec) errors.push(`icons.json: المفتاح ${num} في الفصل ${ch} بلا قسم موجود`)
      const name = ICON_FALLBACK[raw] ?? raw
      need(name, `icons.json ${num}`)
      if (sec) sections[sec.id] = name
    }
  }
  for (const n of [...UI_ICONS.stations, ...Object.values(UI_ICONS.corners), UI_ICONS.trap, UI_ICONS.link]) need(n, 'الواجهة')
  if (errors.length) throw new Error(errors.join('\n'))
  return { sections, parts }
}

// نص الملف المولَّد src/data/icons.tsx
export function iconsModule(sections: Record<string, string>, parts: Record<string, IconPart[]>) {
  return `// مولَّد من content/icons.json ومن مسارات duotone في @phosphor-icons/react (لا تعدّليه يدويًا)
export type IconPart = [string, Record<string, string>]
export const ICON_PARTS: Record<string, IconPart[]> = ${JSON.stringify(parts)}
export const SECTION_ICONS: Record<string, string> = ${JSON.stringify(sections)}
`
}
