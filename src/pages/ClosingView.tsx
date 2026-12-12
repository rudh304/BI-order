import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Topbar } from '../components/Topbar'
import { Inline } from '../components/Inline'
import { story } from '../story/data'
import { CLOSING, isUnlocked } from '../story/journey'
import { ToolLine } from '../story/StoryText'
import { useKitchen } from '../kitchen/store'

// الختام · هل نجحنا؟ نصوصه حرفية من STORY.md، ويُفتح باعتماد المحطة 6
export function ClosingView() {
  const { passed } = useKitchen()
  const c = story.closing
  useEffect(() => {
    document.title = `${c.title} · طلبٌ واحد`
  }, [c.title])
  const [kicker, title] = c.title.split(' · ')

  return (
    <>
      <Topbar />
      <main className="page station kind-data">
        <p className="crumb">
          <Link to="/">خريطة الرحلة</Link>
        </p>
        <header className="station-head">
          <p className="chapter-kicker">
            <span className="kind-dot" aria-hidden="true" />
            {kicker} · {c.chapterLabel}
          </p>
          <h1>{title}</h1>
        </header>
        {!isUnlocked(CLOSING, passed) ? (
          <p>
            <span aria-hidden="true">🔒 </span>الختام مقفل، ويُفتح باعتماد المحطة 6. ملف المدير وقاعة التدريب مفتوحان دائمًا:{' '}
            <Link to="/manager/2#s-2-11">دورة BPM في ملف المدير</Link>.
          </p>
        ) : (
          <div className="scene closing">
            <div className="segment">
              {c.lines.map((l, i) => (
                <p key={i} className="segment-text">
                  <Inline text={l} />
                </p>
              ))}
              <ToolLine tool={c.tool} refs={c.refs} />
            </div>
            {c.after.map((l, i) => (
              <p key={i} className="segment-text closing-after">
                <Inline text={l} />
              </p>
            ))}
            <div className="actions">
              <Link to="/kitchen/cases" className="btn">
                {c.button}
              </Link>
            </div>
          </div>
        )}
      </main>
    </>
  )
}
