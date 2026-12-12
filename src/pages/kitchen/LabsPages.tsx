import { useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Topbar } from '../../components/Topbar'
import { getLab, labs } from '../../labs/registry'

export function LabsList() {
  useEffect(() => {
    document.title = 'المعامل · قاعة التدريب'
  }, [])
  return (
    <>
      <Topbar />
      <main className="page">
        <p className="crumb">
          <Link to="/kitchen">قاعة التدريب</Link>
        </p>
        <h1 className="page-h">المعامل</h1>
        <p className="muted">تفاعل يُفهِم: مهمة صغيرة، ثم تصحيح فوري، ثم اسم الفكرة في المنهج. وكل معمل موجود أيضًا داخل محطته في الرحلة.</p>
        <ul className="corners" role="list">
          {labs.map((l) => (
            <li key={l.id}>
              <Link to={`/kitchen/labs/${l.id}`} className="corner">
                <span className="corner-name">{l.title}</span>
                <span className="corner-note">المحطة {l.stations.join('، ')}</span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}

export function LabPage() {
  const { id } = useParams()
  const lab = id ? getLab(id) : undefined
  useEffect(() => {
    if (lab) document.title = `${lab.title} · المعامل`
  }, [lab])
  if (!lab)
    return (
      <>
        <Topbar />
        <main className="page">
          <p>لا يوجد معمل بهذا الاسم.</p>
          <Link to="/kitchen/labs">كل المعامل</Link>
        </main>
      </>
    )
  const i = labs.indexOf(lab)
  const next = labs[i + 1]
  return (
    <>
      <Topbar />
      <main className="page">
        <p className="crumb">
          <Link to="/kitchen">قاعة التدريب</Link> · <Link to="/kitchen/labs">المعامل</Link>
        </p>
        <h1 className="page-h">{lab.title}</h1>
        <section className="lab" aria-label={lab.title}>
          <lab.Component />
        </section>
        {next && (
          <p>
            <Link to={`/kitchen/labs/${next.id}`} className="btn-text">
              المعمل التالي: {next.title} ←
            </Link>
          </p>
        )}
      </main>
    </>
  )
}
