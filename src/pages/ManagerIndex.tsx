import { Link } from 'react-router-dom'
import { useEffect } from 'react'
import { chapters, kindOf } from '../content/data'
import { SectionToc } from '../components/ChapterView'
import { Topbar } from '../components/Topbar'

export function ManagerIndex() {
  useEffect(() => {
    document.title = 'ملف المدير · طلبٌ واحد'
  }, [])

  return (
    <>
    <Topbar />
    <main className="page index">
      <header className="index-head">
        <p className="brand">طلبٌ واحد</p>
        <h1>ملف المدير</h1>
        <p className="muted">المنهج كاملًا بالترتيب، وبجانب كل قسم رقم صفحته في ملف السلايدات.</p>
      </header>

      <ol className="chapters">
        {chapters.map((c) => (
          <li key={c.n} className={`chapter-entry kind-${kindOf(c.n)}`}>
            <Link to={`/manager/${c.n}`} className="chapter-link">
              <span className="chapter-n">{c.n}</span>
              <span className="chapter-names">
                <span className="chapter-title">{c.title.replace(/^الفصل [^:]+:\s*/, '')}</span>
                <span className="en chapter-en" dir="ltr" lang="en">
                  {c.titleEn}
                </span>
              </span>
            </Link>
            <details className="chapter-sections">
              <summary>أقسام الفصل ({c.sections.length})</summary>
              <SectionToc chapter={c} />
            </details>
          </li>
        ))}
      </ol>
    </main>
    </>
  )
}
