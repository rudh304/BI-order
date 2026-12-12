import { Link } from 'react-router-dom'
import type { Chapter } from '../content/types'
import { kindOf } from '../content/data'
import { sectionItems } from '../kitchen/data'
import { Blocks } from './Blocks'
import { UiIcon } from './UiIcon'
import { SECTION_ICONS } from '../data/icons'

export function SectionToc({ chapter }: { chapter: Chapter }) {
  return (
    <ol className="toc">
      {chapter.sections.map((s) => (
        <li key={s.id} className={`toc-l${s.level}`}>
          <Link to={`/manager/${chapter.n}#${s.id}`}>
            {s.num && <span className="toc-num">{s.num}</span>}
            <span className="toc-title">{s.title}</span>
          </Link>
        </li>
      ))}
    </ol>
  )
}

// محتوى الفصل كاملًا. يُرسم أيضًا في check:content لعدّ ما يظهر
export function ChapterView({ chapter }: { chapter: Chapter }) {
  return (
    <article className={`chapter kind-${kindOf(chapter.n)}`}>
      <header className="chapter-head">
        <p className="chapter-kicker">
          <span className="kind-dot" aria-hidden="true" />
          الفصل {chapter.n}
        </p>
        <h1 data-c="h">{chapter.title}</h1>
        <p className="en chapter-en" dir="ltr" lang="en">
          {chapter.titleEn}
        </p>
      </header>

      <nav aria-label={`أقسام الفصل ${chapter.n}`} className="chapter-toc">
        <h2 className="toc-h">أقسام الفصل</h2>
        <SectionToc chapter={chapter} />
      </nav>

      <div className="chapter-intro">
        <Blocks blocks={chapter.intro} />
      </div>

      {chapter.sections.map((s) => {
        const H = s.level === 3 ? 'h3' : 'h2'
        const count = sectionItems(chapter.n, s).length
        return (
          <section key={s.id} id={s.id} className={`sec sec-l${s.level}`} aria-labelledby={`${s.id}-h`}>
            {count > 0 && (
              <p className="quiz-me">
                <Link to={`/kitchen/section/${chapter.n}/${s.id}`} className="chip-link" aria-label={`اختبريني في ${s.num ?? s.title} (${count} سؤال)`}>
                  اختبريني · {count}
                </Link>
              </p>
            )}
            <H id={`${s.id}-h`} data-c="h">
              <UiIcon name={SECTION_ICONS[s.id]} className="sec-icon" />
              {s.num && <span className="sec-num">{s.num}</span>} {s.title}
            </H>
            <Blocks blocks={s.blocks} />
          </section>
        )
      })}
    </article>
  )
}
