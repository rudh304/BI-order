import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Topbar } from '../components/Topbar'
import { Inline } from '../components/Inline'
import { story } from '../story/data'
import { CLOSING, isUnlocked, nextStation } from '../story/journey'
import { useKitchen } from '../kitchen/store'

// فنجان ببخار خفيف؛ الحركة تتوقف مع تقليل الحركة
function Cup() {
  return (
    <svg className="cup" viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
      <path className="steam s1" d="M24 20c-3-4 3-6 0-10" />
      <path className="steam s2" d="M32 20c-3-4 3-6 0-10" />
      <path className="steam s3" d="M40 20c-3-4 3-6 0-10" />
      <path className="cup-body" d="M14 26h36v10a16 16 0 0 1-16 16h-4a16 16 0 0 1-16-16z" />
      <path className="cup-handle" d="M50 30h3a6 6 0 0 1 0 12h-4" />
      <path className="cup-plate" d="M10 56h44" />
    </svg>
  )
}

function status(n: number, passed: number[]) {
  if (n === CLOSING)
    return isUnlocked(n, passed)
      ? { text: 'مفتوح', icon: '', cls: 'is-open' }
      : { text: 'مقفل · يُفتح باعتماد المحطة 6', icon: '🔒', cls: 'is-locked' }
  if (passed.includes(n)) return { text: 'معتمدة', icon: '✓', cls: 'is-passed' }
  if (!isUnlocked(n, passed)) return { text: `مقفلة · تُفتح باعتماد المحطة ${n - 1}`, icon: '🔒', cls: 'is-locked' }
  return { text: 'مفتوحة', icon: '', cls: 'is-open' }
}

export function Home() {
  const { passed } = useKitchen()
  useEffect(() => {
    document.title = 'طلبٌ واحد · مراجعة تفاعلية لمقرر ذكاء الأعمال'
  }, [])
  const next = nextStation(passed)
  const startTo = `/station/${next}`

  return (
    <>
      <Topbar />
      <main className="page home">
        <header className="home-head">
          <Cup />
          <h1 className="brand-h">طلبٌ واحد</h1>
          <p className="muted">مراجعة تفاعلية لمقرر ذكاء الأعمال</p>
        </header>

        <div className="opening">
          {story.opening.map((l, i) => (
            <p key={i}>
              <Inline text={l} />
            </p>
          ))}
        </div>

        <div className="actions">
          <Link to={startTo} className="btn">
            ابدئي الرحلة
          </Link>
          <Link to="/manager" className="btn-text">
            المذاكرة مباشرة
          </Link>
        </div>

        <h2 className="map-h">خريطة الرحلة</h2>
        <ol className="journey" role="list">
          {story.map.map((row, i) => {
            const n = i < 6 ? i + 1 : CLOSING
            const st = status(n, passed)
            const [num, title] = row.label.split(' · ')
            const kind = n <= 2 ? 'data' : n <= 6 ? 'analysis' : 'closing'
            const body = (
              <>
                <span className="stop-dot" aria-hidden="true">
                  {n === CLOSING ? '↻' : num}
                </span>
                <span className="stop-body">
                  <span className="stop-title">{n === CLOSING ? row.label : title}</span>
                  <span className="stop-meta">
                    {row.chapter}
                    {row.question && ` · ${row.question}`}
                  </span>
                  <span className={`stop-status ${st.cls}`}>
                    {st.icon && <span aria-hidden="true">{st.icon} </span>}
                    {st.text}
                  </span>
                </span>
              </>
            )
            const canOpen = isUnlocked(n, passed)
            return (
              <li key={row.label} className={`stop kind-${kind} ${st.cls}`}>
                {canOpen ? (
                  <Link to={`/station/${n}`} className="stop-link">
                    {body}
                  </Link>
                ) : (
                  <div className="stop-link" aria-disabled="true">
                    {body}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
        <p className="map-note">{story.mapNote}</p>
      </main>
    </>
  )
}
