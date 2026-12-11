import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Topbar } from '../../components/Topbar'
import { findSection, sectionItems } from '../../kitchen/data'
import { shuffle } from '../../kitchen/engine'
import { QuizRunner } from '../../kitchen/Quiz'

// «اختبريني»: أسئلة قسم واحد فقط (حسب page)
export function SectionQuiz() {
  const { ch, sec } = useParams()
  const n = Number(ch)
  const section = sec ? findSection(n, sec) : undefined
  const [round, setRound] = useState(0)
  const qs = useMemo(() => (section ? shuffle(sectionItems(n, section)) : []), [n, section, round])
  useEffect(() => {
    if (section) document.title = `اختبريني · ${section.num ?? section.title}`
  }, [section])

  if (!section)
    return (
      <>
        <Topbar />
        <main className="page">
          <p>لا يوجد قسم بهذا الرقم.</p>
          <Link to="/manager">ملف المدير</Link>
        </main>
      </>
    )

  return (
    <>
      <Topbar />
      <main className="page">
        <p className="crumb">
          <Link to={`/manager/${n}#${section.id}`}>
            → {section.num ? `${section.num} ` : ''}
            {section.title.replace(/\*\*/g, '')} <span className="page-chip">{section.pageLabel}</span>
          </Link>
        </p>
        <h1 className="page-h">اختبريني</h1>
        <QuizRunner key={round} items={qs} onRestart={() => setRound(round + 1)} />
      </main>
    </>
  )
}
