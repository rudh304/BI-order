import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Topbar } from '../../components/Topbar'
import { TrapText } from '../../components/Blocks'
import { chapters } from '../../content/data'
import { findSection, secHref, secLabel, sectionItems, traps } from '../../kitchen/data'
import { QuizRunner } from '../../kitchen/Quiz'
import type { Trap } from '../../kitchen/types'

// الفخاخ مجمعة حسب القسم، وتحت كل قسم أسئلة match وtf المرتبطة به
function groupBySection(list: Trap[]) {
  const groups: { key: string; traps: Trap[] }[] = []
  for (const t of list) {
    const key = `${t.sec.ch}:${t.sec.id}`
    const g = groups.find((x) => x.key === key)
    if (g) g.traps.push(t)
    else groups.push({ key, traps: [t] })
  }
  return groups
}

function SectionPractice({ ch, id }: { ch: number; id: string }) {
  const sec = findSection(ch, id)
  const practice = sec ? sectionItems(ch, sec).filter((q) => q.type === 'match' || q.type === 'tf') : []
  const [open, setOpen] = useState(false)
  const [n, setN] = useState(0)
  if (!practice.length) return null
  return (
    <div className="practice">
      <button type="button" className="chip" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'أغلقي التدريب' : `تدربي: ${practice.length} من صِلي وصواب/خطأ`}
      </button>
      {open && <QuizRunner key={n} items={practice} onRestart={() => setN(n + 1)} />}
    </div>
  )
}

export function TrapsList({ list = traps, practice = true }: { list?: Trap[]; practice?: boolean }) {
  return (
    <>
      {chapters.map((c) => {
        const groups = groupBySection(list.filter((t) => t.sec.ch === c.n))
        if (!groups.length) return null
        return (
          <section key={c.n} className={`trap-chapter kind-${c.n <= 2 ? 'data' : 'analysis'}`}>
            <h2 className="group-h">
              <span className="kind-dot" aria-hidden="true" /> الفصل {c.n}
            </h2>
            {groups.map((g) => (
              <div key={g.key} className="trap-group">
                <p className="trap-sec">
                  <Link to={secHref(g.traps[0].sec)}>
                    {secLabel(g.traps[0].sec)} <span className="page-chip">{g.traps[0].sec.pageLabel}</span>
                  </Link>
                </p>
                {g.traps.map((t, i) => (
                  <TrapText key={i} text={t.text} />
                ))}
                {practice && <SectionPractice ch={g.traps[0].sec.ch} id={g.traps[0].sec.id} />}
              </div>
            ))}
          </section>
        )
      })}
    </>
  )
}

export function Traps() {
  useEffect(() => {
    document.title = 'لا تخلطي · المطبخ'
  }, [])
  return (
    <>
      <Topbar />
      <main className="page">
        <p className="crumb">
          <Link to="/kitchen">المطبخ</Link>
        </p>
        <h1 className="page-h">لا تخلطي</h1>
        <p className="muted">كل الفخاخ من ملف المدير، وتحت كل قسم أسئلة صِلي وصواب/خطأ المرتبطة به.</p>
        <TrapsList />
      </main>
    </>
  )
}
