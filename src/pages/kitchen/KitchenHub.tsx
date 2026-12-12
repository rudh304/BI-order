import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Topbar } from '../../components/Topbar'
import { allAnswerable, cards, cases, items, traps } from '../../kitchen/data'
import { dayNumber, dueIds } from '../../kitchen/engine'
import { useKitchen } from '../../kitchen/store'
import { labs } from '../../labs/registry'
import { ResetProgress } from '../../components/ResetProgress'
import { UiIcon } from '../../components/UiIcon'
import { UI_ICONS } from '../../content/icons'

export function KitchenHub() {
  const { deck, results } = useKitchen()
  const due = dueIds(deck, dayNumber()).length
  const inDeck = Object.keys(deck).length
  useEffect(() => {
    document.title = 'قاعة التدريب · طلبٌ واحد'
  }, [])

  const corners = [
    { to: '/kitchen/mixed', icon: UI_ICONS.corners.mixed, name: 'اختبار مخلوط', note: `10 أو 20 أو 40 سؤالًا مخلوطة بين الفصول، مع فلتر الفصول والمستوى · ${items.length} سؤالًا في البنك` },
    { to: '/kitchen/traps', icon: UI_ICONS.corners.traps, name: 'لا تخلطي', note: `${traps.length} فخًا من المحتوى، وتحت كل قسم أسئلة صِلي وصواب/خطأ` },
    { to: '/kitchen/cases', icon: UI_ICONS.corners.cases, name: 'قضايا المقهى', note: `${cases.length} قضايا، كل واحدة تجمع فصولًا مختلفة` },
    {
      to: '/kitchen/mistakes',
      icon: UI_ICONS.corners.mistakes,
      name: 'أخطائي',
      note: inDeck ? `${inDeck} في الصناديق · ${due} مستحقة اليوم` : 'كل خطأ في أي تدريب يدخل هنا، ويخرج بعد ثلاث إجابات صحيحة متتالية',
    },
    { to: '/kitchen/labs', icon: UI_ICONS.corners.labs, name: 'المعامل', note: `${labs.length} معامل: تفاعل قصير مع تصحيح فوري، وكل واحد داخل محطته أيضًا` },
    { to: '/kitchen/cards', icon: UI_ICONS.corners.cards, name: 'بطاقات المراجعة', note: `${cards.length} بطاقة من جداول المصطلحات والتعريفات` },
    { to: '/kitchen/night', icon: UI_ICONS.corners.night, name: 'ليلة الاختبار', note: 'الفخاخ + أخطائي المتبقية + التسلسلات فقط' },
  ]

  return (
    <>
      <Topbar />
      <main className="page">
        <header className="index-head">
          <p className="brand">طلبٌ واحد</p>
          <h1>قاعة التدريب</h1>
          <p className="muted">اختبارات وتدريب لكل الفصول، مفتوحة دائمًا.</p>
          <p className="quick-note">
            تريدين مراجعة سريعة؟ ابدئي <Link to="/kitchen/mixed">بالاختبار المخلوط</Link> أو{' '}
            <Link to="/kitchen/night">ليلة الاختبار</Link>.
          </p>
        </header>
        <ProgressLine results={results} />
        <div className="reset-row">
          <ResetProgress />
        </div>
        <ul className="corners" role="list">
          {corners.map((c) => (
            <li key={c.to}>
              <Link to={c.to} className="corner">
                <span className="corner-name">
                  <UiIcon name={c.icon} className="corner-icon" />
                  {c.name}
                </span>
                <span className="corner-note">{c.note}</span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}

// تقدّم كل فصل في سطر واحد: نسبة الإجابات الصحيحة من آخر إجابة لكل سؤال أُجيب عنه
function ProgressLine({ results }: { results: Record<string, { ok: boolean }> }) {
  const rows = [1, 2, 3, 4, 5, 6].map((ch) => {
    const done = allAnswerable.filter((q) => q.ch === ch && results[q.id])
    const ok = done.filter((q) => results[q.id].ok).length
    return { ch, done: done.length, pct: done.length ? Math.round((ok / done.length) * 100) : null }
  })
  return (
    <p className="progress-line" aria-label="تقدّم كل فصل: نسبة الإجابات الصحيحة">
      <span className="pl-label">تقدّمك:</span>
      {rows.map((r) => (
        <span key={r.ch} className={`pl-ch kind-${r.ch <= 2 ? 'data' : 'analysis'}`}>
          الفصل {r.ch} <b>{r.pct === null ? '—' : `${r.pct}%`}</b>
        </span>
      ))}
    </p>
  )
}
