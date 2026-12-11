import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, NavLink, useParams } from 'react-router-dom'
import { Topbar } from '../components/Topbar'
import { Inline } from '../components/Inline'
import { ChapterView } from '../components/ChapterView'
import { getChapter, kindOf } from '../content/data'
import { items, secHref, secLabel } from '../kitchen/data'
import { grade, mcqOptions, type Response } from '../kitchen/engine'
import { Feedback, McqView, QuizRunner, TfView } from '../kitchen/Quiz'
import { passStation, useKitchen } from '../kitchen/store'
import type { Item, Mcq } from '../kitchen/types'
import { getStation, stepsFor, type StepKey } from '../story/data'
import { CLOSING, GATE_PASS, GATE_SIZE, gatePassed, isUnlocked, pickGate, pickPretest } from '../story/journey'
import { labsForStation } from '../labs/registry'
import { LabFrame } from '../labs/LabFrame'
import { ClosingView } from './ClosingView'
import { SegmentView } from '../story/StoryText'

// إجابات «قبل أن تقرئي» تبقى طوال الجلسة حتى يُرجع إليها بعد المشهد (لا تُحسب ولا تُحفظ)
const pretestSession = new Map<number, { qs: Item[]; options: Record<string, string[]>; answers: Record<string, Response> }>()

function usePretest(n: number) {
  if (!pretestSession.has(n)) {
    const qs = pickPretest(items, n)
    const options = Object.fromEntries(qs.filter((q): q is Mcq => q.type === 'mcq').map((q) => [q.id, mcqOptions(q)]))
    pretestSession.set(n, { qs, options, answers: {} })
  }
  const s = pretestSession.get(n)!
  const [answers, setAnswers] = useState(s.answers)
  const answer = (id: string, r: Response) => {
    s.answers = { ...s.answers, [id]: r }
    setAnswers(s.answers)
  }
  return { qs: s.qs, options: s.options, answers, answer }
}

// سطر واحد دائمًا: أسماء مختصرة على الشاشة الضيقة، وتمرير أفقي داخل الشريط وحده إن لزم
function StepNav({ n, step }: { n: number; step: StepKey }) {
  const steps = stepsFor(labsForStation(n).length > 0)
  useEffect(() => {
    document.querySelector('.steps a.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [step])
  return (
    <nav aria-label="خطوات المحطة" className="steps-wrap">
      <ol className="steps">
        {steps.map((s, i) => (
          <li key={s.key}>
            <NavLink
              to={`/station/${n}/${s.key}`}
              className={s.key === step ? 'active' : ''}
              aria-current={s.key === step ? 'step' : undefined}
              aria-label={`${i + 1}. ${s.label}`}
            >
              <span className="step-n">{i + 1}</span>
              <span className="step-full">{s.label}</span>
              <span className="step-short" aria-hidden="true">
                {s.short}
              </span>
            </NavLink>
          </li>
        ))}
      </ol>
    </nav>
  )
}

// الخطوة التي تلي خطوة ما في هذه المحطة
function nextOf(n: number, step: StepKey) {
  const steps = stepsFor(labsForStation(n).length > 0)
  return steps[steps.findIndex((s) => s.key === step) + 1]
}

function NextStep({ n, to, label }: { n: number; to: StepKey; label: string }) {
  return (
    <div className="actions">
      <Link to={`/station/${n}/${to}`} className="btn">
        {label} ←
      </Link>
    </div>
  )
}

// ---------- 1. قبل أن تقرئي ----------
function Pretest({ n }: { n: number }) {
  const { qs, options, answers, answer } = usePretest(n)
  const done = qs.every((q) => answers[q.id])
  return (
    <section aria-labelledby="pre-h">
      <h2 id="pre-h" className="step-h">
        قبل أن تقرئي
      </h2>
      <p className="muted">سؤالان للمحاولة فقط، لا يُحسبان. أجيبي بما تتذكرين.</p>
      {qs.map((q, i) => {
        const chosen = answers[q.id]
        const opts = q.type === 'mcq' ? options[q.id] : ['صواب', 'خطأ']
        const value = (o: string): Response => (q.type === 'mcq' ? { type: 'mcq', choice: o } : { type: 'tf', value: o === 'صواب' })
        const isChosen = (o: string) =>
          !!chosen && (chosen.type === 'mcq' ? chosen.choice === o : chosen.type === 'tf' && chosen.value === (o === 'صواب'))
        return (
          <div key={q.id} className="pre-q">
            <p className="q-text">
              <span className="muted">{i + 1}. </span>
              <Inline text={q.q} />
            </p>
            <ul className="options" role="list">
              {opts.map((o) => (
                <li key={o}>
                  <button type="button" className={`option${isChosen(o) ? ' is-chosen' : chosen ? ' is-dim' : ''}`} disabled={!!chosen} onClick={() => answer(q.id, value(o))}>
                    {isChosen(o) && <span className="mark-icon" aria-hidden="true">●</span>}
                    <span>
                      <Inline text={o} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {chosen && <p className="pre-note" role="status">ستعودين إليها بعد المشهد.</p>}
          </div>
        )
      })}
      {done ? <NextStep n={n} to="scene" label="إلى المشهد" /> : (
        <div className="actions">
          <Link to={`/station/${n}/scene`} className="btn-text">
            تخطّي إلى المشهد
          </Link>
        </div>
      )}
    </section>
  )
}

// ---------- 2. المشهد ----------
function Scene({ n }: { n: number }) {
  const station = getStation(n)!
  const [shown, setShown] = useState(1)
  const all = shown >= station.segments.length
  return (
    <section aria-labelledby="scene-h">
      <h2 id="scene-h" className="step-h">
        المشهد
      </h2>
      <div className="scene" aria-live="polite">
        {station.segments.slice(0, shown).map((s, i) => (
          <SegmentView key={i} s={s} invoice={n === 1 && i === 0} />
        ))}
      </div>
      {!all ? (
        <div className="actions">
          <button type="button" className="btn" onClick={() => setShown((s) => s + 1)}>
            التالي
          </button>
          <span className="muted small">
            {shown} من {station.segments.length}
          </span>
        </div>
      ) : (
        <>
          <PretestReview n={n} />
          <NextStep n={n} to="file" label="إلى ملف المدير" />
        </>
      )}
    </section>
  )
}

// العودة إلى سؤالي البداية بعد المشهد: الإجابة الصحيحة والسبب
function PretestReview({ n }: { n: number }) {
  const { qs, options, answers } = usePretest(n)
  return (
    <div className="pre-review">
      <h3 className="step-h3">عودة إلى سؤالي البداية</h3>
      {qs.every((q) => !answers[q.id]) && (
        <p className="muted">
          لم تجيبي عنهما. <Link to={`/station/${n}/pre`}>أجيبي عنهما أولًا</Link>
        </p>
      )}
      {qs.map((q) => {
        const r = answers[q.id]
        if (!r) return null
        return (
          <div key={q.id} className="pre-q">
            <p className="q-text">
              <Inline text={q.q} />
            </p>
            {q.type === 'mcq' && <McqView q={q} options={options[q.id]} answered={r} onAnswer={() => {}} />}
            {q.type === 'tf' && <TfView q={q} answered={r} onAnswer={() => {}} />}
            <Feedback q={q} ok={grade(q, r)} />
          </div>
        )
      })}
    </div>
  )
}

// ---------- 3. ملف المدير ----------
function File({ n }: { n: number }) {
  const ch = getChapter(n)!
  return (
    <section aria-label="ملف المدير">
      <p className="muted">
        محتوى الفصل كاملًا. يمكنكِ أيضًا فتحه في <Link to={`/manager/${n}`}>ملف المدير</Link>.
      </p>
      <ChapterView chapter={ch} />
      <NextStep n={n} to={nextOf(n, 'file').key} label={`إلى ${nextOf(n, 'file').label}`} />
    </section>
  )
}

// ---------- المعمل (إن وُجد للمحطة) ----------
function Lab({ n }: { n: number }) {
  return (
    <section aria-labelledby="lab-h">
      <h2 id="lab-h" className="step-h">
        المعمل
      </h2>
      {labsForStation(n).map((l) => (
        <LabFrame key={l.id} lab={l} />
      ))}
      <NextStep n={n} to="gate" label="إلى اعتماد رغد" />
    </section>
  )
}

// ---------- اعتماد رغد ----------
function GateResult({ n, results, retry }: { n: number; results: { q: Item; ok: boolean }[]; retry: () => void }) {
  const correct = results.filter((r) => r.ok).length
  const pass = gatePassed(correct)
  useEffect(() => {
    if (pass) passStation(n)
  }, [pass, n])
  const wrong = results.filter((r) => !r.ok)
  return (
    <div className="summary gate-result" role="status">
      <p className="score">
        {correct} من {results.length}
      </p>
      {pass ? (
        <>
          <p className={`verdict is-ok`}>✓ اعتمدت رغد المحطة {n}.</p>
          <div className="actions">
            <Link to={`/kitchen/cases?ch=${n}`} className="btn">
              قضايا الفصل في المطبخ
            </Link>
            <Link to={`/station/${n + 1}`} className="btn-text">
              {n < 6 ? 'المحطة التالية' : 'إلى الختام'} ←
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className="verdict is-bad">
            ✗ تحتاجين {GATE_PASS} إجابات صحيحة من {GATE_SIZE}.
          </p>
          <ul className="gate-wrong" role="list">
            {wrong.map(({ q }) => (
              <li key={q.id}>
                <p className="mistake-q">
                  <Inline text={q.q} />
                </p>
                <p className="fb-label">السبب</p>
                <p>
                  <Inline text={q.why} />
                </p>
                <p className="sec-link">
                  <Link to={secHref(q.sec)}>
                    ← القسم {secLabel(q.sec)} <span className="page-chip">ص{q.page}</span>
                  </Link>
                </p>
              </li>
            ))}
          </ul>
          <div className="actions">
            <button type="button" className="btn" onClick={retry}>
              محاولة بأسئلة جديدة
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function Gate({ n }: { n: number }) {
  const [round, setRound] = useState(0)
  const [previous, setPrevious] = useState<string[]>([])
  const qs = useMemo(() => pickGate(items, n, previous), [n, previous, round])
  const retry = () => {
    setPrevious(qs.map((q) => q.id))
    setRound(round + 1)
  }
  return (
    <section aria-labelledby="gate-h">
      <h2 id="gate-h" className="step-h">
        اعتماد رغد
      </h2>
      <p className="muted">
        {GATE_SIZE} أسئلة من الفصل{n > 1 ? '، واحد منها من فصل سابق' : ''}. {GATE_PASS} إجابات صحيحة تفتح المحطة التالية، والمحاولات مفتوحة.
      </p>
      <QuizRunner key={round} items={qs} summary={(results) => <GateResult n={n} results={results} retry={retry} />} />
    </section>
  )
}

// ---------- الصفحة ----------
export function StationPage() {
  const params = useParams()
  const n = Number(params.n)
  const step = (params.step ?? 'pre') as StepKey
  const station = getStation(n)
  const { passed } = useKitchen()

  useEffect(() => {
    if (station) document.title = `المحطة ${n} · ${station.title}`
  }, [n, station])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [step])

  if (n === CLOSING) return <ClosingView />
  if (!station || !stepsFor(labsForStation(n).length > 0).some((s) => s.key === step)) return <Navigate to={station ? `/station/${n}` : '/'} replace />

  const locked = !isUnlocked(n, passed)

  return (
    <>
      <Topbar />
      <main className={`page station kind-${kindOf(n)}`}>
        <p className="crumb">
          <Link to="/">خريطة الرحلة</Link>
        </p>
        <header className="station-head">
          <p className="chapter-kicker">
            <span className="kind-dot" aria-hidden="true" />
            المحطة {n} · {station.chapterLabel}
          </p>
          <h1>{station.title}</h1>
        </header>
        {locked ? (
          <p>
            <span aria-hidden="true">🔒 </span>هذه المحطة مقفلة، وتُفتح باعتماد المحطة {n - 1}. ملف المدير والمطبخ مفتوحان دائمًا:{' '}
            <Link to={`/manager/${n}`}>الفصل {n} في ملف المدير</Link>.
          </p>
        ) : (
          <>
            <StepNav n={n} step={step} />
            {step === 'pre' && <Pretest n={n} />}
            {step === 'scene' && <Scene n={n} />}
            {step === 'file' && <File n={n} />}
            {step === 'lab' && <Lab n={n} />}
            {step === 'gate' && <Gate n={n} />}
          </>
        )}
      </main>
    </>
  )
}
