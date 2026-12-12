import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Topbar } from '../../components/Topbar'
import { items, LEVELS } from '../../kitchen/data'
import { pick } from '../../kitchen/engine'
import { QuizRunner } from '../../kitchen/Quiz'
import type { Item } from '../../kitchen/types'

const CHAPTERS = [1, 2, 3, 4, 5, 6]
const COUNTS = [10, 20, 40] // 40 لاختبار 20 ديسمبر الشامل في الخطة

function toggle(list: number[], v: number) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v].sort()
}

export function MixedQuiz() {
  const [params] = useSearchParams()
  const [count, setCount] = useState(() => (COUNTS.includes(Number(params.get('n'))) ? Number(params.get('n')) : 10))
  const [chs, setChs] = useState(CHAPTERS)
  const [levels, setLevels] = useState([1, 2, 3, 4])
  const [byChapter, setByChapter] = useState(false)
  const [round, setRound] = useState<Item[] | null>(null)
  const [n, setN] = useState(0)

  useEffect(() => {
    document.title = 'اختبار مخلوط · قاعة التدريب'
  }, [])

  const pool = useMemo(() => items.filter((q) => chs.includes(q.ch) && levels.includes(q.l ?? 0)), [chs, levels])
  const start = () => {
    setRound(pick(pool, count, byChapter))
    setN(n + 1)
  }

  return (
    <>
      <Topbar />
      <main className="page">
        <p className="crumb">
          <Link to="/kitchen">قاعة التدريب</Link>
        </p>
        <h1 className="page-h">اختبار مخلوط</h1>
        {round ? (
          <>
            <QuizRunner
              key={n}
              items={round}
              onRestart={start}
              doneExtra={
                <button type="button" className="btn-text" onClick={() => setRound(null)}>
                  غيّري الإعدادات
                </button>
              }
            />
          </>
        ) : (
          <div className="setup">
            <fieldset>
              <legend>عدد الأسئلة</legend>
              <div className="chips">
                {COUNTS.map((c) => (
                  <button key={c} type="button" className="chip" aria-pressed={count === c} onClick={() => setCount(c)}>
                    {c}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>الفصول</legend>
              <div className="chips">
                {CHAPTERS.map((c) => (
                  <button key={c} type="button" className="chip" aria-pressed={chs.includes(c)} onClick={() => setChs(toggle(chs, c))}>
                    الفصل {c}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>المستوى</legend>
              <div className="chips">
                {[1, 2, 3, 4].map((l) => (
                  <button key={l} type="button" className="chip" aria-pressed={levels.includes(l)} onClick={() => setLevels(toggle(levels, l))}>
                    {l} · {LEVELS[l]}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>الترتيب</legend>
              <div className="chips">
                <button type="button" className="chip" aria-pressed={!byChapter} onClick={() => setByChapter(false)}>
                  مخلوطة بين الفصول
                </button>
                <button type="button" className="chip" aria-pressed={byChapter} onClick={() => setByChapter(true)}>
                  مرتبة حسب الفصل
                </button>
              </div>
            </fieldset>
            <p className="muted">
              {pool.length} سؤالًا تطابق اختيارك
              {pool.length < count && pool.length > 0 ? `، فستأتي كلها (${pool.length})` : ''}.
            </p>
            <div className="actions">
              <button type="button" className="btn" disabled={!pool.length} onClick={start}>
                ابدئي
              </button>
            </div>
          </div>
        )}
      </main>
    </>
  )
}
