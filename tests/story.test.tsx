import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import { describe, expect, it } from 'vitest'
import { loadChapters, loadKitchen, loadStory } from '../scripts/build-content'
import { CLOSING, gatePassed, GATE_SIZE, isUnlocked, nextStation, pickGate, pickPretest } from '../src/story/journey'
import { SegmentView } from '../src/story/StoryText'

const chapters = loadChapters()
const { items } = loadKitchen(chapters)
const story = loadStory(chapters)
const STORY = readFileSync(join(__dirname, '..', 'STORY.md'), 'utf8').replace(/\r/g, '')

function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}
const text = (html: string) => html.replace(/<\/?(strong|bdi)\b[^>]*>/g, '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"')

describe('نصوص القصة', () => {
  it('كل مقطع وسطر «الأداة» منقول حرفيًا من STORY.md', () => {
    expect(story.stations).toHaveLength(6)
    expect(story.stations[0].segments).toHaveLength(4)
    for (const st of story.stations)
      for (const s of st.segments) {
        expect(STORY).toContain(s.text)
        expect(STORY).toContain(`الأداة: ${s.tool}`)
      }
    for (const l of story.opening) expect(STORY).toContain(`> ${l}`)
  })

  it('الختام حرفي من STORY.md، وسطر أداته يشير إلى 2.11 و2.13', () => {
    const c = story.closing
    for (const l of [...c.lines, ...c.after]) expect(STORY).toContain(`> ${l}`)
    expect(STORY).toContain(`> الأداة: ${c.tool}`)
    expect(c.refs.map((r) => r.id)).toEqual(['s-2-11', 's-2-13'])
    expect(STORY).toContain(`«${c.button}»`)
  })

  it('كل مقطع في المحطات الست يُعرض بنصه، وكل رقم في «الأداة» رابط إلى قسمه بمعرّف s-X-Y', () => {
    for (const s of story.stations.flatMap((st) => st.segments)) {
      const html = renderToStaticMarkup(
        <StaticRouter location="/station/1/scene">
          <SegmentView s={s} />
        </StaticRouter>,
      )
      expect(text(html)).toContain(s.text.replace(/\*\*/g, ''))
      for (const r of s.refs) {
        expect(r.id).toBe(`s-${r.num.replace('.', '-')}`)
        expect(html).toContain(`href="/manager/${r.ch}#${r.id}"`)
        expect(chapters.find((c) => c.n === r.ch)!.sections.some((x) => x.id === r.id)).toBe(true)
      }
    }
  })

  it('فاتورة سارة وحدها بخط اليد، وكلماتها من المقطع الأول', () => {
    const s = story.stations[0].segments[0]
    const html = renderToStaticMarkup(
      <StaticRouter location="/station/1/scene">
        <SegmentView s={s} invoice />
      </StaticRouter>,
    )
    const hand = [...html.matchAll(/<p class="hand">([^<]+)<\/p>/g)].map((m) => m[1])
    expect(hand.length).toBeGreaterThan(0)
    for (const h of hand) for (const w of h.split(' · ')) expect(s.text).toContain(w)
  })
})

describe('الرحلة', () => {
  it('القفل: المحطة n تُفتح باعتماد n−1، والختام باعتماد 6', () => {
    expect(isUnlocked(1, [])).toBe(true)
    expect(isUnlocked(2, [])).toBe(false)
    expect(isUnlocked(2, [1])).toBe(true)
    expect(isUnlocked(CLOSING, [1, 2, 3, 4, 5])).toBe(false)
    expect(isUnlocked(CLOSING, [6])).toBe(true)
    expect(nextStation([])).toBe(1)
    expect(nextStation([1, 2])).toBe(3)
    expect(nextStation([1, 2, 3, 4, 5, 6])).toBe(CLOSING)
  })

  it('اعتماد رغد: 4 من 5 تفتح، و3 لا', () => {
    expect(gatePassed(5)).toBe(true)
    expect(gatePassed(4)).toBe(true)
    expect(gatePassed(3)).toBe(false)
  })

  it('المحطة 1: خمسة أسئلة كلها من الفصل الأول', () => {
    for (let s = 1; s < 20; s++) {
      const qs = pickGate(items, 1, [], seeded(s))
      expect(qs).toHaveLength(GATE_SIZE)
      expect(qs.every((q) => q.ch === 1)).toBe(true)
      expect(new Set(qs.map((q) => q.id)).size).toBe(GATE_SIZE)
    }
  })

  it('من الفصل الثاني: أربعة من الفصل وواحد من فصل سابق', () => {
    for (const ch of [2, 3, 4, 5, 6])
      for (let s = 1; s < 10; s++) {
        const qs = pickGate(items, ch, [], seeded(s))
        expect(qs).toHaveLength(GATE_SIZE)
        expect(qs.filter((q) => q.ch === ch)).toHaveLength(GATE_SIZE - 1)
        expect(qs.filter((q) => q.ch < ch)).toHaveLength(1)
      }
  })

  it('المحاولة الجديدة بأسئلة لم تظهر في السابقة', () => {
    const first = pickGate(items, 1, [], seeded(3)).map((q) => q.id)
    const second = pickGate(items, 1, first, seeded(4)).map((q) => q.id)
    expect(second.some((id) => first.includes(id))).toBe(false)
  })

  it('قبل أن تقرئي: سؤالان من الفصل، مستوى 1 أو 2', () => {
    const qs = pickPretest(items, 1, seeded(9))
    expect(qs).toHaveLength(2)
    for (const q of qs) {
      expect(q.ch).toBe(1)
      expect([1, 2]).toContain(q.l)
    }
  })
})
