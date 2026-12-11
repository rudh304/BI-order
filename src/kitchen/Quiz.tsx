import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Inline } from '../components/Inline'
import { correctOption, grade, matchChoices, matchRows, mcqOptions, orderItems, orderPositions, type Response } from './engine'
import { caseById, secHref, secLabel } from './data'
import { recordAnswer } from './store'
import type { Item, Match, Mcq, Order, Tf } from './types'

const Mark = ({ ok }: { ok: boolean }) => (
  <span className={`mark-icon ${ok ? 'is-ok' : 'is-bad'}`} aria-label={ok ? 'صحيح' : 'خطأ'}>
    {ok ? '✓' : '✗'}
  </span>
)

// ---------- mcq وأجزاء القضايا ----------
export function McqView({ q, options, answered, onAnswer }: { q: Mcq; options: string[]; answered?: Response; onAnswer: (r: Response) => void }) {
  const chosen = answered?.type === 'mcq' ? answered.choice : null
  const right = correctOption(q)
  return (
    <ul className="options" role="list">
      {options.map((o) => {
        const state = !answered ? '' : o === right ? 'is-ok' : o === chosen ? 'is-bad' : 'is-dim'
        return (
          <li key={o}>
            <button type="button" className={`option ${state}`} disabled={!!answered} onClick={() => onAnswer({ type: 'mcq', choice: o })}>
              {answered && (o === right || o === chosen) && <Mark ok={o === right} />}
              <span>
                <Inline text={o} />
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export function TfView({ q, answered, onAnswer }: { q: Tf; answered?: Response; onAnswer: (r: Response) => void }) {
  const chosen = answered?.type === 'tf' ? answered.value : null
  return (
    <ul className="options" role="list">
      {[true, false].map((v) => {
        const state = !answered ? '' : v === q.answer ? 'is-ok' : v === chosen ? 'is-bad' : 'is-dim'
        return (
          <li key={String(v)}>
            <button type="button" className={`option ${state}`} disabled={!!answered} onClick={() => onAnswer({ type: 'tf', value: v })}>
              {answered && (v === q.answer || v === chosen) && <Mark ok={v === q.answer} />}
              <span>{v ? 'صواب' : 'خطأ'}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

// ---------- order: بالنقر، بلا سحب ----------
function OrderView({ q, shuffled, answered, onAnswer }: { q: Order; shuffled: string[]; answered?: Response; onAnswer: (r: Response) => void }) {
  const [seq, setSeq] = useState<string[]>([])
  const placed = answered?.type === 'order' ? answered.seq : seq
  const pool = shuffled.filter((x) => !placed.includes(x))
  const marks = answered ? orderPositions(q, placed) : null
  return (
    <div className="order">
      <p className="hint">انقري العناصر بالترتيب الصحيح، والنقر على عنصر في ترتيبك يرجعه.</p>
      <ol className="order-slots" aria-label="ترتيبك">
        {q.items.map((_, i) => (
          <li key={i} className={marks ? (marks[i] ? 'is-ok' : 'is-bad') : ''}>
            <span className="slot-n">{i + 1}</span>
            {placed[i] ? (
              <button type="button" className="slot-item" disabled={!!answered} onClick={() => setSeq((s) => s.filter((x) => x !== placed[i]))}>
                {marks && <Mark ok={marks[i]} />}
                <Inline text={placed[i]} />
              </button>
            ) : (
              <span className="slot-empty" aria-hidden="true">—</span>
            )}
          </li>
        ))}
      </ol>
      {!answered && (
        <>
          <div className="pool" role="group" aria-label="العناصر">
            {pool.map((x) => (
              <button key={x} type="button" className="chip" onClick={() => setSeq((s) => (s.includes(x) ? s : [...s, x]))}>
                <Inline text={x} />
              </button>
            ))}
          </div>
          <div className="actions">
            <button type="button" className="btn" disabled={seq.length < q.items.length} onClick={() => onAnswer({ type: 'order', seq })}>
              تحققي
            </button>
            {seq.length > 0 && (
              <button type="button" className="btn-text" onClick={() => setSeq([])}>
                من جديد
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}

// ---------- match: اختاري صفًا ثم طرفه ----------
function MatchView({ q, choices, answered, onAnswer }: { q: Match; choices: string[]; answered?: Response; onAnswer: (r: Response) => void }) {
  const [picks, setPicks] = useState<(string | null)[]>(() => q.pairs.map(() => null))
  const [active, setActive] = useState(0)
  const shown = answered?.type === 'match' ? answered.picks : picks
  const marks = answered ? matchRows(q, shown) : null

  const choose = (c: string) => {
    const next = [...picks]
    next[active] = c
    setPicks(next)
    const empty = next.findIndex((p, i) => p === null && i !== active)
    if (empty >= 0) setActive(empty)
  }

  return (
    <div className="match">
      {!answered && <p className="hint">اختاري صفًا، ثم انقري ما يناسبه من الخيارات أدناه. الخيار الواحد قد يصلح لأكثر من صف.</p>}
      <ul className="match-rows" role="list">
        {q.pairs.map(([left], i) => (
          <li key={i} className={marks ? (marks[i] ? 'is-ok' : 'is-bad') : i === active ? 'is-active' : ''}>
            <button type="button" className="match-row" disabled={!!answered} aria-pressed={!answered && i === active} onClick={() => setActive(i)}>
              <span className="match-left">
                <Inline text={left} />
              </span>
              <span className="match-right">
                {marks && <Mark ok={marks[i]} />}
                {shown[i] ? <Inline text={shown[i]!} /> : <span className="muted">اختاري…</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {!answered && (
        <>
          <div className="pool" role="group" aria-label={`خيارات الصف ${active + 1}`}>
            {choices.map((c) => (
              <button key={c} type="button" className="chip" onClick={() => choose(c)}>
                <Inline text={c} />
              </button>
            ))}
          </div>
          <div className="actions">
            <button type="button" className="btn" disabled={picks.some((p) => p === null)} onClick={() => onAnswer({ type: 'match', picks })}>
              تحققي
            </button>
          </div>
        </>
      )}
    </div>
  )
}

// ---------- بعد الإجابة: الصحيح، والسبب، وولماذا ليس غيره؟، ورابط القسم ----------
export function Feedback({ q, ok }: { q: Item; ok: boolean }) {
  const why = q.type === 'mcq' && q.wrong ? q.options.slice(1).filter((o) => q.wrong![o]) : []
  return (
    <div className="feedback" role="status">
      <p className={`verdict ${ok ? 'is-ok' : 'is-bad'}`}>
        <Mark ok={ok} /> {ok ? 'صحيح' : 'خطأ'}
      </p>
      {!ok && (
        <div className="right-answer">
          <p className="fb-label">الصحيح</p>
          {q.type === 'mcq' && (
            <p>
              <Inline text={correctOption(q)} />
            </p>
          )}
          {q.type === 'tf' && <p>{q.answer ? 'صواب' : 'خطأ'}</p>}
          {q.type === 'order' && (
            <ol className="plain-ol">
              {q.items.map((x) => (
                <li key={x}>
                  <Inline text={x} />
                </li>
              ))}
            </ol>
          )}
          {q.type === 'match' && (
            <ul className="plain-ul">
              {q.pairs.map(([a, b], i) => (
                <li key={i}>
                  <Inline text={a} /> ← <Inline text={b} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <p className="fb-label">السبب</p>
      <p>
        <Inline text={q.why} />
      </p>
      {why.length > 0 && (
        <>
          <p className="fb-label">ولماذا ليس غيره؟</p>
          <ul className="plain-ul">
            {why.map((o) => (
              <li key={o}>
                <strong>
                  <Inline text={o} />
                </strong>
                : <Inline text={q.type === 'mcq' ? q.wrong![o] : ''} />
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="sec-link">
        <Link to={secHref(q.sec)}>
          ← القسم {secLabel(q.sec)} <span className="page-chip">ص{q.page}</span>
        </Link>
      </p>
    </div>
  )
}

export function CaseStory({ caseId, withTitle = true }: { caseId: string; withTitle?: boolean }) {
  const c = caseById.get(caseId)
  if (!c) return null
  return (
    <div className="case-story">
      <p className="case-tag">قضية من المقهى{withTitle && ` · ${c.title}`}</p>
      <p className="case-text">{c.story}</p>
    </div>
  )
}

// ---------- مشغّل الأسئلة ----------
export function QuizRunner({
  items,
  onRestart,
  showStory = true,
  doneExtra,
  summary,
}: {
  items: Item[]
  onRestart?: () => void
  showStory?: boolean
  doneExtra?: ReactNode
  summary?: (results: { q: Item; ok: boolean }[]) => ReactNode // يحل محل الملخص الافتراضي (اعتماد رغد)
}) {
  // الخلط مرة واحدة لكل جولة
  const shown = useMemo(
    () =>
      items.map((q) =>
        q.type === 'mcq' ? mcqOptions(q) : q.type === 'order' ? orderItems(q) : q.type === 'match' ? matchChoices(q) : [],
      ),
    [items],
  )
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState<{ r: Response; ok: boolean }[]>([])

  if (!items.length) return <p className="muted">لا توجد أسئلة هنا.</p>

  if (idx >= items.length) {
    if (summary) return <>{summary(items.map((q, i) => ({ q, ok: !!answers[i]?.ok })))}</>
    const score = answers.filter((a) => a.ok).length
    const wrong = items.filter((_, i) => !answers[i]?.ok)
    return (
      <div className="summary">
        <p className="score">
          {score} من {items.length}
        </p>
        {wrong.length > 0 ? (
          <>
            <p className="fb-label">راجعي هذه (دخلت «أخطائي»)</p>
            <ul className="plain-ul">
              {wrong.map((q) => (
                <li key={q.id}>
                  <Inline text={q.q} />{' '}
                  <Link to={secHref(q.sec)} className="small">
                    القسم {secLabel(q.sec)}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>كلها صحيحة.</p>
        )}
        <div className="actions">
          {onRestart && (
            <button type="button" className="btn" onClick={onRestart}>
              جولة جديدة
            </button>
          )}
          {doneExtra}
        </div>
      </div>
    )
  }

  const q = items[idx]
  const current = answers[idx]
  const onAnswer = (r: Response) => {
    const ok = grade(q, r)
    recordAnswer(q.id, ok)
    const next = [...answers]
    next[idx] = { r, ok }
    setAnswers(next)
  }

  return (
    <div className="quiz">
      <div className="quiz-progress">
        <span>
          السؤال {idx + 1} من {items.length}
        </span>
        <span className="muted">الفصل {q.ch}</span>
        <span className="bar" aria-hidden="true">
          <span style={{ width: `${((idx + (current ? 1 : 0)) / items.length) * 100}%` }} />
        </span>
      </div>
      {showStory && q.type === 'mcq' && q.caseId && <CaseStory caseId={q.caseId} />}
      <p className="q-text">
        <Inline text={q.q} />
      </p>
      <div key={q.id}>
        {q.type === 'mcq' && <McqView q={q} options={shown[idx]} answered={current?.r} onAnswer={onAnswer} />}
        {q.type === 'tf' && <TfView q={q} answered={current?.r} onAnswer={onAnswer} />}
        {q.type === 'order' && <OrderView q={q} shuffled={shown[idx]} answered={current?.r} onAnswer={onAnswer} />}
        {q.type === 'match' && <MatchView q={q} choices={shown[idx]} answered={current?.r} onAnswer={onAnswer} />}
      </div>
      {current && (
        <>
          <Feedback q={q} ok={current.ok} />
          <div className="actions">
            <button type="button" className="btn" autoFocus onClick={() => setIdx(idx + 1)}>
              {idx + 1 < items.length ? 'التالي' : 'النتيجة'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
