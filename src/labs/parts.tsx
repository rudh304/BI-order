import { Fragment, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Inline } from '../components/Inline'
import { gradeSort, type SortItem } from './logic'
import type { Quote } from './prepare'
import raw from '../data/labs.json'
import type { LabsData } from './prepare'

export const labsData = raw as unknown as LabsData

const Mark = ({ ok }: { ok: boolean }) => (
  <span className={`mark-icon ${ok ? 'is-ok' : 'is-bad'}`} aria-label={ok ? 'صحيح' : 'خطأ'}>
    {ok ? '✓' : '✗'}
  </span>
)

// «مثال المقهى»: كل رقم أو اسم من القصة ليس محتوى
export function CafeTag() {
  return <p className="cafe-tag tag-extra">مثال المقهى · للتوضيح، وليس من المنهج</p>
}

// سطر الختام في كل معمل: «هذا اسمه في المنهج: …» برابط القسم s-X-Y
export function LabFooter({ terms }: { terms: { ch: number; id: string; num: string; title: string }[] }) {
  return (
    <p className="lab-footer">
      <span className="lab-footer-label">هذا اسمه في المنهج:</span>{' '}
      {terms.map((t, i) => (
        <Fragment key={t.id}>
          {i > 0 && '، '}
          <Link to={`/manager/${t.ch}#${t.id}`}>
            {t.num} {t.title.replace(/\*\*/g, '')}
          </Link>
        </Fragment>
      ))}
    </p>
  )
}

// اقتباس من ملف المدير مع رابط قسمه
export function QuoteLine({ q, label }: { q: Quote; label?: string }) {
  return (
    <p className="lab-quote">
      {label && <span className="fb-label-inline">{label} </span>}
      <Inline text={q.text} />{' '}
      <Link to={`/manager/${q.ch}#${q.id}`} className="small">
        (ملف المدير)
      </Link>
    </p>
  )
}

// سؤال باختيار واحد وتصحيح فوري
export function Choice({
  prompt,
  options,
  accept,
  explain,
}: {
  prompt: ReactNode
  options: string[]
  accept: string[]
  explain?: ReactNode
}) {
  const [chosen, setChosen] = useState<string | null>(null)
  const ok = chosen !== null && accept.includes(chosen)
  return (
    <div className="lab-choice">
      <p className="lab-task">{prompt}</p>
      <ul className="options" role="list">
        {options.map((o) => {
          const state = !chosen ? '' : accept.includes(o) ? 'is-ok' : o === chosen ? 'is-bad' : 'is-dim'
          return (
            <li key={o}>
              <button type="button" className={`option ${state}`} disabled={!!chosen} onClick={() => setChosen(o)}>
                {chosen && (accept.includes(o) || o === chosen) && <Mark ok={accept.includes(o)} />}
                <span>
                  <Inline text={o} />
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {chosen && (
        <div className="feedback" role="status">
          <p className={`verdict ${ok ? 'is-ok' : 'is-bad'}`}>
            <Mark ok={ok} /> {ok ? 'صحيح' : 'خطأ'}
          </p>
          {explain}
          <button type="button" className="btn-text" onClick={() => setChosen(null)}>
            حاولي مرة أخرى
          </button>
        </div>
      )}
    </div>
  )
}

// فرز بالسحب، وبالنقر بديلًا: انقري العنصر ثم انقري فئته
export function Sorter({
  items,
  bins,
  after,
  onReset,
  explain,
}: {
  items: SortItem[]
  bins: { key: string; label: string }[]
  after?: ReactNode
  onReset?: () => void
  explain?: (item: SortItem) => ReactNode // شرح يظهر تحت كل عنصر بعد التحقق
}) {
  const [placed, setPlaced] = useState<Record<string, string>>({})
  const [sel, setSel] = useState<string | null>(null)
  const [checked, setChecked] = useState(false)
  const [over, setOver] = useState<string | null>(null)
  const pool = items.filter((i) => !placed[i.id])
  const marks = checked ? gradeSort(items, placed) : null
  const markOf = (id: string) => (marks ? marks[items.findIndex((i) => i.id === id)] : null)
  // تحديثات دالية: نقرات سريعة متتالية لا تُسقط عنصرًا
  const place = (id: string, bin: string) => {
    setPlaced((p) => ({ ...p, [id]: bin }))
    setSel(null)
  }
  const unplace = (id: string) =>
    setPlaced((p) => {
      const next = { ...p }
      delete next[id]
      return next
    })
  const reset = () => {
    setPlaced({})
    setChecked(false)
    setSel(null)
    onReset?.()
  }
  const binLabel = (k: string) => bins.find((b) => b.key === k)?.label ?? k

  return (
    <div className="sorter">
      {!checked && pool.length > 0 && (
        <>
          <p className="hint">انقري عنصرًا ثم انقري فئته، أو اسحبيه إليها.</p>
          <div className="pool" role="group" aria-label="عناصر للفرز">
            {pool.map((it) => (
              <button
                key={it.id}
                type="button"
                className="chip"
                draggable
                aria-pressed={sel === it.id}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', it.id)
                  setSel(it.id)
                }}
                onClick={() => setSel(sel === it.id ? null : it.id)}
              >
                <Inline text={it.text} />
              </button>
            ))}
          </div>
        </>
      )}
      <div className="bins">
        {bins.map((b) => (
          <div
            key={b.key}
            className={`bin${over === b.key ? ' is-over' : ''}`}
            onDragOver={(e) => {
              if (checked) return
              e.preventDefault()
              setOver(b.key)
            }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => {
              e.preventDefault()
              setOver(null)
              const id = e.dataTransfer.getData('text/plain')
              if (id && !checked) place(id, b.key)
            }}
          >
            <button type="button" className="bin-head" disabled={checked || !sel} onClick={() => sel && place(sel, b.key)}>
              <Inline text={b.label} />
              {sel && !checked && <span className="bin-cta"> ← ضعيه هنا</span>}
            </button>
            <ul className="bin-items" role="list">
              {items
                .filter((it) => placed[it.id] === b.key)
                .map((it) => {
                  const m = markOf(it.id)
                  return (
                    <li key={it.id} className={m === null ? '' : m ? 'is-ok' : 'is-bad'}>
                      <button type="button" className="bin-item" disabled={checked} onClick={() => unplace(it.id)} aria-label={checked ? undefined : 'أعيديه'}>
                        {m !== null && <Mark ok={m} />}
                        <span>
                          <Inline text={it.text} />
                          {m === false && (
                            <span className="bin-correct">
                              {' '}
                              · مكانه: <Inline text={binLabel(it.bin)} />
                            </span>
                          )}
                        </span>
                      </button>
                      {checked && explain && <p className="bin-explain">{explain(it)}</p>}
                    </li>
                  )
                })}
            </ul>
          </div>
        ))}
      </div>
      <div className="actions">
        {!checked && (
          <button type="button" className="btn" disabled={pool.length > 0} onClick={() => setChecked(true)}>
            تحققي
          </button>
        )}
        {(checked || Object.keys(placed).length > 0) && (
          <button type="button" className="btn-text" onClick={reset}>
            من جديد
          </button>
        )}
      </div>
      {checked && marks && (
        <div className="feedback" role="status">
          <p className={`verdict ${marks.every(Boolean) ? 'is-ok' : 'is-bad'}`}>
            <Mark ok={marks.every(Boolean)} /> {marks.filter(Boolean).length} من {marks.length} في مكانها
          </p>
          {after}
        </div>
      )}
    </div>
  )
}
