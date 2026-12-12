import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Topbar } from '../../components/Topbar'
import { Inline } from '../../components/Inline'
import { byId, secHref, secLabel } from '../../kitchen/data'
import { BOX_DAYS, dayNumber, dueIds, shuffle, STREAK_TO_LEAVE } from '../../kitchen/engine'
import { QuizRunner } from '../../kitchen/Quiz'
import { useKitchen } from '../../kitchen/store'
import type { Item } from '../../kitchen/types'

const dueLabel = (due: number, today: number) => {
  const d = due - today
  return d <= 0 ? 'مستحق اليوم' : d === 1 ? 'بعد يوم' : `بعد ${d} أيام`
}

export function Mistakes() {
  const { deck } = useKitchen()
  const today = dayNumber()
  const [round, setRound] = useState<Item[] | null>(null)
  const [n, setN] = useState(0)
  useEffect(() => {
    document.title = 'أخطائي · قاعة التدريب'
  }, [])

  const ids = Object.keys(deck).filter((id) => byId.has(id))
  const due = dueIds(deck, today).filter((id) => byId.has(id))
  const start = () => {
    setRound(shuffle(dueIds(deck, today).flatMap((id) => byId.get(id) ?? [])))
    setN(n + 1)
  }

  return (
    <>
      <Topbar />
      <main className="page">
        <p className="crumb">
          <Link to="/kitchen">قاعة التدريب</Link>
        </p>
        <h1 className="page-h">أخطائي</h1>
        <p className="muted">
          الخطأ يرجع للصندوق 1. الصناديق 1 و2 و3 تظهر بعد {BOX_DAYS.join(' و')} أيام، و{STREAK_TO_LEAVE} إجابات صحيحة متتالية
          تُخرج السؤال.
        </p>

        {round ? (
          <QuizRunner
            key={n}
            items={round}
            doneExtra={
              <button type="button" className="btn-text" onClick={() => setRound(null)}>
                عودي إلى الصناديق
              </button>
            }
          />
        ) : ids.length === 0 ? (
          <p>لا أخطاء محفوظة الآن. كل سؤال تخطئين فيه في أي تدريب يدخل هنا تلقائيًا.</p>
        ) : (
          <>
            <dl className="boxes">
              {[1, 2, 3].map((b) => (
                <div key={b}>
                  <dt>الصندوق {b}</dt>
                  <dd>{ids.filter((id) => deck[id].box === b).length}</dd>
                </div>
              ))}
            </dl>
            <div className="actions">
              <button type="button" className="btn" disabled={!due.length} onClick={start}>
                {due.length ? `راجعي المستحق اليوم (${due.length})` : 'لا شيء مستحق اليوم'}
              </button>
            </div>
            <ul className="mistake-list" role="list">
              {ids
                .sort((a, b) => deck[a].due - deck[b].due)
                .map((id) => {
                  const q = byId.get(id)!
                  const c = deck[id]
                  return (
                    <li key={id}>
                      <p className="mistake-q">
                        <Inline text={q.q} />
                      </p>
                      <p className="mistake-meta">
                        الصندوق {c.box} · {dueLabel(c.due, today)} · صحيحة متتالية {c.streak} من {STREAK_TO_LEAVE} ·{' '}
                        <Link to={secHref(q.sec)}>{secLabel(q.sec)}</Link>
                      </p>
                    </li>
                  )
                })}
            </ul>
          </>
        )}
      </main>
    </>
  )
}
