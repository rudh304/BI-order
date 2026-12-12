// يحوّل content/ إلى بيانات في src/data/ قبل التشغيل والبناء
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseChapter, resolveLinks } from '../src/content/parse'
import { buildCards, collectTraps, prepareQuestions } from '../src/kitchen/prepare'
import { parseStory } from '../src/story/prepare'
import { prepareLabs } from '../src/labs/prepare'
import { iconsModule, prepareIcons, type IconsFile } from '../src/content/icons'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

export function loadChapters() {
  const chapters = [1, 2, 3, 4, 5, 6].map((n) => parseChapter(n, readFileSync(join(root, 'content', `ch${n}.md`), 'utf8')))
  resolveLinks(chapters)
  return chapters
}

export function loadKitchen(chapters = loadChapters()) {
  const raw = JSON.parse(readFileSync(join(root, 'content', 'questions.json'), 'utf8'))
  return {
    ...prepareQuestions(raw, chapters),
    traps: collectTraps(chapters),
    cards: buildCards(chapters),
  }
}

export function loadStory(chapters = loadChapters()) {
  return parseStory(readFileSync(join(root, 'STORY.md'), 'utf8'), readFileSync(join(root, 'DESIGN.md'), 'utf8'), chapters)
}

export function loadLabs(chapters = loadChapters(), story = loadStory(chapters)) {
  return prepareLabs(chapters, readFileSync(join(root, 'DESIGN.md'), 'utf8'), readFileSync(join(root, 'STORY.md'), 'utf8'), story.stations)
}

export function loadIcons(chapters = loadChapters()) {
  const file = JSON.parse(readFileSync(join(root, 'content', 'icons.json'), 'utf8')) as IconsFile
  // نقرأ ملفات الحزمة نصًّا (index.mjs وdefs/): أسرع بكثير من استيراد المكتبة كلها
  const dist = join(root, 'node_modules', '@phosphor-icons', 'react', 'dist')
  return prepareIcons(file, chapters, {
    index: readFileSync(join(dist, 'index.mjs'), 'utf8'),
    defs: (f) => {
      try {
        return readFileSync(join(dist, 'defs', `${f}.mjs`), 'utf8')
      } catch {
        return null
      }
    },
  })
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    const chapters = loadChapters()
    const kitchen = loadKitchen(chapters)
    mkdirSync(join(root, 'src', 'data'), { recursive: true })
    writeFileSync(join(root, 'src', 'data', 'chapters.json'), JSON.stringify(chapters))
    writeFileSync(join(root, 'src', 'data', 'kitchen.json'), JSON.stringify(kitchen))
    const story = loadStory(chapters)
    writeFileSync(join(root, 'src', 'data', 'story.json'), JSON.stringify(story))
    writeFileSync(join(root, 'src', 'data', 'labs.json'), JSON.stringify(loadLabs(chapters, story)))
    const icons = loadIcons(chapters)
    writeFileSync(join(root, 'src', 'data', 'icons.tsx'), iconsModule(icons.sections, icons.parts))
    console.log(`icons: ${Object.keys(icons.sections).length} قسمًا · ${Object.keys(icons.parts).length} أيقونة`)
    console.log(`story: ${story.stations.length} محطات · ${story.stations.reduce((a, s) => a + s.segments.length, 0)} مقطعًا`)
    console.log(
      `content: ${chapters.length} فصول · ${kitchen.items.length} سؤالًا + ${kitchen.cases.length} قضايا · ${kitchen.traps.length} فخًا · ${kitchen.cards.length} بطاقة ← src/data/`,
    )
  } catch (e) {
    console.error((e as Error).message)
    process.exit(1)
  }
}
