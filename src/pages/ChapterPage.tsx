import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { chapters, getChapter } from '../content/data'
import { ChapterView } from '../components/ChapterView'
import { Topbar } from '../components/Topbar'
import { load, save } from '../storage'

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function ChapterPage() {
  const { ch } = useParams()
  const chapter = getChapter(Number(ch))
  const { hash } = useLocation()
  const [paper, setPaper] = useState(() => load('paper', false))

  useEffect(() => {
    if (chapter) document.title = `${chapter.title} · ملف المدير`
  }, [chapter])

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0)
      return
    }
    const el = document.getElementById(decodeURIComponent(hash.slice(1)))
    el?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }, [hash, ch])

  if (!chapter)
    return (
      <main className="page">
        <p>لا يوجد فصل بهذا الرقم.</p>
        <Link to="/manager">عودي إلى الفهرس</Link>
      </main>
    )

  const prev = getChapter(chapter.n - 1)
  const next = getChapter(chapter.n + 1)
  const togglePaper = () => {
    setPaper(!paper)
    save('paper', !paper)
  }

  return (
    <>
      <Topbar>
        <span className="topbar-title">الفصل {chapter.n}</span>
        <button type="button" className="chip" aria-pressed={paper} onClick={togglePaper}>
          {paper ? 'ليلي' : 'ورق'}
        </button>
      </Topbar>
      <main className={`page reading${paper ? ' paper' : ''}`}>
        <ChapterView chapter={chapter} />
        <nav className="chapter-nav" aria-label="التنقل بين الفصول">
          {prev ? (
            <Link to={`/manager/${prev.n}`} className="nav-prev">
              → الفصل {prev.n}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link to={`/manager/${next.n}`} className="nav-next">
              الفصل {next.n} ←
            </Link>
          ) : (
            <span />
          )}
        </nav>
        <p className="muted small">{chapters.length} فصول · المحتوى من ملفات المقرر كما هي</p>
      </main>
    </>
  )
}
