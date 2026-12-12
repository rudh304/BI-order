import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Topbar } from '../../components/Topbar'
import { caseById, cases } from '../../kitchen/data'
import { CaseStory, QuizRunner } from '../../kitchen/Quiz'

export function CasesList() {
  // ?ch=n من «اعتماد رغد»: القضايا التي فيها سؤال من الفصل n
  const [params] = useSearchParams()
  const ch = Number(params.get('ch')) || null
  const list = ch ? cases.filter((c) => c.parts.some((p) => p.ch === ch)) : cases
  useEffect(() => {
    document.title = 'قضايا المقهى · قاعة التدريب'
  }, [])
  return (
    <>
      <Topbar />
      <main className="page">
        <p className="crumb">
          <Link to="/kitchen">قاعة التدريب</Link>
        </p>
        <h1 className="page-h">قضايا المقهى</h1>
        <p className="muted">موقف واحد من المقهى، وأسئلته من فصول مختلفة. المقهى للتوضيح فقط، والمعتمد ما في ملف المدير.</p>
        {ch && (
          <p>
            قضايا فيها أسئلة من الفصل {ch} · <Link to="/kitchen/cases">كل القضايا</Link>
          </p>
        )}
        <ul className="corners" role="list">
          {list.map((c) => (
            <li key={c.id}>
              <Link to={`/kitchen/cases/${c.id}`} className="corner">
                <span className="corner-name">{c.title}</span>
                <span className="corner-note">
                  {c.parts.length} أسئلة · من الفصول {[...new Set(c.parts.map((p) => p.ch))].join('، ')}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}

export function CasePlay() {
  const { id } = useParams()
  const c = id ? caseById.get(id) : undefined
  const [n, setN] = useState(0)
  useEffect(() => {
    if (c) document.title = `${c.title} · قضايا المقهى`
  }, [c])
  if (!c)
    return (
      <>
        <Topbar />
        <main className="page">
          <p>لا توجد قضية بهذا الاسم.</p>
          <Link to="/kitchen/cases">كل القضايا</Link>
        </main>
      </>
    )
  const i = cases.indexOf(c)
  const next = cases[i + 1]
  return (
    <>
      <Topbar />
      <main className="page">
        <p className="crumb">
          <Link to="/kitchen">قاعة التدريب</Link> · <Link to="/kitchen/cases">قضايا المقهى</Link>
        </p>
        <h1 className="page-h">{c.title}</h1>
        <CaseStory caseId={c.id} withTitle={false} />
        <QuizRunner
          key={`${c.id}-${n}`}
          items={c.parts}
          showStory={false}
          onRestart={() => setN(n + 1)}
          doneExtra={
            next && (
              <Link to={`/kitchen/cases/${next.id}`} className="btn-text">
                القضية التالية: {next.title} ←
              </Link>
            )
          }
        />
      </main>
    </>
  )
}
