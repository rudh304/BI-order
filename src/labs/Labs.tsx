// المعامل السبعة. كل معمل: مهمة صغيرة، ثم تصحيح فوري، ثم سطر «هذا اسمه في المنهج».
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Inline } from '../components/Inline'
import { shuffle } from '../kitchen/engine'
import {
  actionsFor,
  basketKindItems,
  breakEvenCups,
  CROISSANT,
  DIRTY_COLUMNS,
  dirtyRows,
  etlItems,
  invoices,
  journeyItems,
  journeyBin,
  LATTE,
  profit,
  ruleFor,
  totalCount,
  withLatte,
  zAt,
  type FlawKey,
} from './logic'
import { CafeTag, Choice, LabFooter, labsData as L, QuoteLine, Sorter } from './parts'

// ---------- 1. رحلة الطلب ----------
export function OrderJourneyLab() {
  const [stop, setStop] = useState<number | null>(null)
  const [round, setRound] = useState(0)
  const items = useMemo(() => journeyItems(L.journey), [round])
  const s = stop === null ? null : L.journey.stops[stop]
  return (
    <div className="lab-body">
      <p className="lab-task">طلب سارة يتحرك من محطة إلى محطة. انقري كل محطة لتري تعريفها من ملف المدير.</p>
      <ol className="seq lab-stops">
        {L.journey.stops.map((st, i) => (
          <li key={st.label}>
            <span className="dot">{i + 1}</span>
            <div className="item-body">
              <button type="button" className={`stop-btn${stop === i ? ' is-active' : ''}`} aria-expanded={stop === i} onClick={() => setStop(stop === i ? null : i)}>
                {st.label}
              </button>
              {stop === i && s && <QuoteLine q={s.quote} />}
            </div>
          </li>
        ))}
      </ol>
      <CafeTag />
      <p className="lab-task">ثم افرزي أسئلة المقهى: أيها يجيب عنه OLTP، وأيها OLAP؟</p>
      <Sorter
        key={round}
        items={items}
        bins={L.journey.bins.map((b) => ({ key: b, label: b }))}
        onReset={() => setRound(round + 1)}
        explain={(it) => {
          const sys = it.bin === journeyBin(L.journey, 'OLTP') ? 'OLTP' : 'OLAP'
          return (
            <>
              {sys}: {L.journey.hints[sys]}، مثل <Inline text={L.journey.examples[sys]} />{' '}
              <Link to="/manager/1#s-1-9">(1.9)</Link>
            </>
          )
        }}
      />
      <LabFooter terms={L.journey.terms} />
    </div>
  )
}

// ---------- 2. رتبي ETL ----------
export function EtlLab() {
  const [round, setRound] = useState(0)
  const items = useMemo(() => etlItems(L.etl), [round])
  return (
    <div className="lab-body">
      <p className="lab-task">آخر الليل تمر بيانات الفروع بثلاث مراحل. ضعي كل عملية في مرحلتها.</p>
      <Sorter
        key={round}
        items={items}
        bins={L.etl.stages.map((s) => ({ key: s.key, label: s.label }))}
        onReset={() => setRound(round + 1)}
        after={
          <>
            {L.etl.stages.map((s) => (
              <QuoteLine key={s.key} q={s.quote} />
            ))}
            <QuoteLine q={L.etl.joinQuote} label="ولهذا «ضم الفروع» تحويل:" />
          </>
        }
      />
      <LabFooter terms={L.etl.terms} />
    </div>
  )
}

// ---------- 3. جدول متسخ ----------
const FLAW_ORDER: FlawKey[] = ['missing', 'format', 'outlier', 'validity', 'duplicate']
function flawText(key: FlawKey, cells: string[]) {
  const id = cells[0]
  switch (key) {
    case 'missing':
      return `السعر فارغ في الطلب ${id}.`
    case 'outlier':
      return `السعر ${cells[4]} في الطلب ${id}.`
    case 'format':
      return `التاريخ ${cells[2]} في الطلب ${id} مكتوب بطريقة مختلفة عن بقية الفروع.`
    case 'validity':
      return `جنس الزبون «${cells[5]}» في الطلب ${id}.`
    case 'duplicate':
      return `الطلب ${id} مسجل مرتين.`
  }
}

export function DirtyTableLab() {
  const rows = dirtyRows(L.dirty.rows)
  const flawed = FLAW_ORDER.map((key) => {
    const r = rows.findIndex((x) => x.flaw?.key === key)
    return { key, row: r, cells: rows[r].cells }
  })
  const numOf = (r: number) => flawed.findIndex((f) => f.row === r) + 1
  const options = [...L.dirty.tasks, ...L.dirty.props]
  return (
    <div className="lab-body">
      <CafeTag />
      <p className="lab-task">قبل أي تحليل تجدين هذا الجدول. لكل خلل مرقّم: ما مهمة المعالجة أو خاصية الجاهزية التي يخصها؟</p>
      <table className="tbl lab-table">
        <thead>
          <tr>
            {DIRTY_COLUMNS.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={r.flaw ? 'has-flaw' : undefined}>
              {r.cells.map((c, k) => (
                <td key={k} data-label={DIRTY_COLUMNS[k]}>
                  {c || <span className="muted">(فارغ)</span>}
                  {r.flaw?.col === k && <sup className="flaw-n">{numOf(i)}</sup>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <ol className="flaws" role="list">
        {flawed.map((f, i) => {
          const spec = L.dirty.flaws[f.key]
          return (
            <li key={f.key}>
              <Choice
                prompt={
                  <>
                    <span className="flaw-n">{i + 1}</span> {flawText(f.key, f.cells)}
                  </>
                }
                options={options}
                accept={spec.accept}
                explain={
                  <>
                    <p className="fb-label">{spec.accept.length > 1 ? 'الإجابات المقبولة' : 'الإجابة'}</p>
                    <p>{spec.accept.join(' · ')}</p>
                    {spec.quotes.map((q, k) => (
                      <QuoteLine key={k} q={q} />
                    ))}
                  </>
                }
              />
            </li>
          )
        })}
      </ol>
      <LabFooter terms={L.dirty.terms} />
    </div>
  )
}

// ---------- 4. سلة الزبون ----------
export function BasketLab() {
  const invs = useMemo(() => invoices(L.basket), [])
  const w = withLatte(invs)
  const others = Object.keys(w)
  const opts = useMemo(() => shuffle(others), [])
  const [round, setRound] = useState(0)
  const items = useMemo(() => basketKindItems(L.basket), [round])
  const latteCount = totalCount(invs, LATTE)
  const top = Object.entries(w).sort((a, b) => b[1] - a[1])[0][0]
  const mostOverall = others.map((o) => [o, totalCount(invs, o)] as const).sort((a, b) => b[1] - a[1])[0]
  return (
    <div className="lab-body">
      <CafeTag />
      <p className="lab-task">{L.basket.invoices} فواتير من المقهى:</p>
      <ol className="invoices" role="list">
        {invs.map((inv, i) => (
          <li key={i}>
            <span className="invoice-n">فاتورة {i + 1}</span> {inv.join('، ')}
          </li>
        ))}
      </ol>
      <Choice
        prompt="أي صنف يتكرر أكثر مع اللاتيه؟"
        options={opts}
        accept={[top]}
        explain={
          <>
            <p>
              اللاتيه في {latteCount} فواتير، و{CROISSANT} معه في {w[CROISSANT]} منها.
              {mostOverall[0] !== top &&
                ` أما ${mostOverall[0]} فهو الأكثر في كل الفواتير (${mostOverall[1]} من ${invs.length})، لكنه مع اللاتيه في ${w[mostOverall[0]]} فقط.`}
            </p>
            <QuoteLine q={{ text: `**${L.basket.kinds[0].label}**: ${L.basket.kinds[0].example}`, ch: 4, id: 's-4-5' }} />
          </>
        }
      />
      <p className="lab-task">ثم افرزي هذه الأمثلة إلى أنماطها الأربعة (من 4.5 ومن مشهد المحطة 4):</p>
      <Sorter key={round} items={items} bins={L.basket.kinds.map((k) => ({ key: k.label, label: k.label }))} onReset={() => setRound(round + 1)} />
      <LabFooter terms={L.basket.terms} />
    </div>
  )
}

// ---------- 5. جدول القرار (ص37) ----------
export function DecisionLab() {
  const d = L.decision
  const [ans, setAns] = useState<('Y' | 'N')[]>(d.conditions.map(() => 'Y'))
  const rule = ruleFor(d, ans)
  const acts = rule >= 0 ? actionsFor(d, rule) : []
  return (
    <div className="lab-body">
      <p className="lab-task">جدول السلايد كما هو. اختاري الشروط الثلاثة، فيضيء عمود القاعدة وإجراؤها.</p>
      <div className="conds" dir="ltr">
        {d.conditions.map((c, k) => (
          <div key={c.label} className="cond" role="group" aria-label={c.label}>
            <span className="cond-label">{c.label}</span>
            {(['Y', 'N'] as const).map((v) => (
              <button
                key={v}
                type="button"
                className="chip"
                aria-pressed={ans[k] === v}
                onClick={() => setAns((prev) => prev.map((x, i) => (i === k ? v : x)))}
              >
                {v}
              </button>
            ))}
          </div>
        ))}
      </div>
      <table className="tbl grid lab-decision" dir="ltr">
        <thead>
          <tr>
            <th />
            {d.rules.map((r, i) => (
              <th key={r} scope="col" className={i === rule ? 'is-lit' : undefined}>
                {r}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="group">
            <td>Conditions</td>
            {d.rules.map((r) => (
              <td key={r} />
            ))}
          </tr>
          {d.conditions.map((c) => (
            <tr key={c.label}>
              <td>{c.label}</td>
              {c.values.map((v, i) => (
                <td key={i} className={i === rule ? 'is-lit' : undefined}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
          <tr className="group">
            <td>Actions</td>
            {d.rules.map((r) => (
              <td key={r} />
            ))}
          </tr>
          {d.actions.map((a) => (
            <tr key={a.label} className={a.marks[rule] ? 'is-act' : undefined}>
              <td>{a.label}</td>
              {a.marks.map((m, i) => (
                <td key={i} className={i === rule ? 'is-lit' : undefined}>
                  {m ? 'X' : ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="lab-result" role="status">
        القاعدة {d.rules[rule]}:{' '}
        <bdi dir="ltr" className="lab-strong">
          {acts.join(' + ')}
        </bdi>
      </p>
      <LabFooter terms={L.decision.terms} />
    </div>
  )
}

// ---------- 6. البرمجة الخطية (ص40) ----------
export function LpLab() {
  const lp = L.lp
  const [sel, setSel] = useState<string | null>(null)
  const p = lp.points.find((x) => x.name === sel)
  // مساحة الرسم: X₁ من 0 إلى 10، وX₂ من 0 إلى 16
  const sx = (x: number) => 40 + x * 26
  const sy = (y: number) => 272 - y * 15.5
  const line = lp.line
  const a = { x1: lp.x1max, x2: (line.rhs - line.a * lp.x1max) / line.b } // تقاطع الخطين كما في الرسم (≈1.66)
  const c = { x1: (line.rhs - line.b * lp.x2max) / line.a, x2: lp.x2max }
  const region = [c, { x1: lp.x1max, x2: lp.x2max }, a].map((q) => `${sx(q.x1)},${sy(q.x2)}`).join(' ')
  return (
    <div className="lab-body">
      <p className="lab-task">مثال السلايد كما هو. انقري نقطة لتحسبي Z عندها.</p>
      <p className="lab-formula" dir="ltr">
        <code className="formula">{lp.objective}</code>
        <br />
        <code className="formula">S.TO: {lp.constraints.join(' · ')} · X₁, X₂ ≥ 0</code>
      </p>
      <div className="lp-plot" dir="ltr">
        <svg viewBox="0 0 320 300" role="img" aria-label="الرسم: الخطوط الثلاثة والنقاط A وB وC">
          {/* المحاور */}
          <line x1={sx(0)} y1={sy(0)} x2={sx(10.5)} y2={sy(0)} className="axis" />
          <line x1={sx(0)} y1={sy(0)} x2={sx(0)} y2={sy(16.5)} className="axis" />
          {[0, 2, 4, 6, 8, 10].map((t) => (
            <text key={t} x={sx(t)} y={sy(0) + 16} className="tick" textAnchor="middle">
              {t}
            </text>
          ))}
          {[5, 10, 15].map((t) => (
            <text key={t} x={sx(0) - 8} y={sy(t) + 4} className="tick" textAnchor="end">
              {t}
            </text>
          ))}
          <text x={sx(10.5)} y={sy(0) - 6} className="axis-label" textAnchor="end">
            X₁
          </text>
          <text x={sx(0) + 6} y={sy(16.3)} className="axis-label">
            X₂
          </text>
          {/* منطقة الحل الممكنة */}
          <polygon points={region} className="region" />
          {/* الخطوط الثلاثة */}
          <line x1={sx(0)} y1={sy(line.rhs / line.b)} x2={sx(line.rhs / line.a)} y2={sy(0)} className="ln" />
          <line x1={sx(lp.x1max)} y1={sy(0)} x2={sx(lp.x1max)} y2={sy(16)} className="ln" />
          <line x1={sx(0)} y1={sy(lp.x2max)} x2={sx(10.5)} y2={sy(lp.x2max)} className="ln" />
          <text x={sx(0.3)} y={sy(line.rhs / line.b) - 4} className="ln-label">
            {lp.constraints[0].replace('≥', '=')}
          </text>
          <text x={sx(lp.x1max) + 4} y={sy(15.5)} className="ln-label">
            X₁ = {lp.x1max}
          </text>
          <text x={sx(10.4)} y={sy(lp.x2max) + 15} className="ln-label" textAnchor="end">
            X₂ = {lp.x2max}
          </text>
          {/* النقاط */}
          {lp.points.map((q) => (
            <g
              key={q.name}
              className={`pt${sel === q.name ? ' is-sel' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={`النقطة ${q.name} (${q.x1}، ${q.x2})`}
              aria-pressed={sel === q.name}
              onClick={() => setSel(q.name)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setSel(q.name))}
            >
              <circle cx={sx(q.x1)} cy={sy(q.x2)} r={26} className="hit" />
              <circle cx={sx(q.x1)} cy={sy(q.x2)} r={6} className="dotc" />
              <text x={sx(q.x1) + (q.name === 'C' ? -10 : 10)} y={sy(q.x2) + (q.name === 'A' ? 4 : -9)} textAnchor={q.name === 'C' ? 'end' : 'start'} className="pt-label">
                {q.name}({q.x1},{q.x2})
              </text>
            </g>
          ))}
        </svg>
      </div>
      <div className="chips" role="group" aria-label="النقاط">
        {lp.points.map((q) => (
          <button key={q.name} type="button" className="chip" aria-pressed={sel === q.name} onClick={() => setSel(q.name)}>
            <bdi dir="ltr">
              {q.name}({q.x1},{q.x2})
            </bdi>
          </button>
        ))}
      </div>
      {p && (
        <p className="lab-result" role="status" dir="ltr">
          <code className="formula">
            Z({p.name}) = {lp.z[0]} × {p.x1} + {lp.z[1]} × {p.x2} = <strong>{zAt(lp, p)}</strong>
          </code>
        </p>
      )}
      <Choice
        prompt="أي نقطة تجعل الأرباح Z أعظم ما يمكن؟"
        options={lp.points.map((q) => q.name)}
        accept={[lp.points.reduce((x, y) => (zAt(lp, y) > zAt(lp, x) ? y : x)).name]}
        explain={
          <>
            <p dir="ltr" className="lab-formula">
              <code className="formula">{lp.points.map((q) => `Z(${q.name}) = ${zAt(lp, q)}`).join(' · ')}</code>
            </p>
            <p className="aside-note study">
              <span className="badge tag-extra">للتذكر · ليست من السلايدات</span>صورة السلايد مقصوصة قبل الخطوة الأخيرة، والتعويض في Z إكمال للحل.
            </p>
          </>
        }
      />
      <LabFooter terms={L.lp.terms} />
    </div>
  )
}

// ---------- 7. ماذا لو / البحث عن الهدف ----------
function Stepper({ label, value, set, min, max, step, unit }: { label: string; value: number; set: (v: number) => void; min: number; max: number; step: number; unit: string }) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v))
  return (
    <div className="stepper">
      <label>
        <span className="stepper-label">{label}</span>
        <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} />
      </label>
      <div className="stepper-ctl">
        <button type="button" className="chip icon" aria-label={`أنقصي ${label}`} onClick={() => set(clamp(value - step))}>
          −
        </button>
        <output className="stepper-val">
          {value} {unit}
        </output>
        <button type="button" className="chip icon" aria-label={`زيدي ${label}`} onClick={() => set(clamp(value + step))}>
          +
        </button>
      </div>
    </div>
  )
}

export function WhatIfLab() {
  const w = L.whatIf
  const [mode, setMode] = useState<'whatif' | 'goal'>('whatif')
  const [price, setPrice] = useState(w.price)
  const [cups, setCups] = useState(w.breakEven)
  const pr = profit(w, price, cups)
  const need = breakEvenCups(w, price)
  return (
    <div className="lab-body">
      <CafeTag />
      <p className="lab-task">
        سعر الكوب {w.price} ريالًا، وتكلفته {w.cost} ريالات، والتكاليف الثابتة اليومية {w.fixed} ريال.
      </p>
      <div className="chips" role="group" aria-label="الوضع">
        <button type="button" className="chip" aria-pressed={mode === 'whatif'} onClick={() => setMode('whatif')}>
          ماذا لو
        </button>
        <button type="button" className="chip" aria-pressed={mode === 'goal'} onClick={() => setMode('goal')}>
          البحث عن الهدف
        </button>
      </div>
      {mode === 'whatif' ? (
        <>
          <p className="hint">غيّري المدخلات وانظري إلى المخرج.</p>
          <Stepper label="سعر الكوب" value={price} set={setPrice} min={6} max={30} step={1} unit="ريال" />
          <Stepper label="الأكواب يوميًا" value={cups} set={setCups} min={0} max={400} step={10} unit="كوب" />
          <p className="lab-result" role="status">
            الربح اليومي = ({price} − {w.cost}) × {cups} − {w.fixed} ={' '}
            <strong className={pr >= 0 ? 'is-ok' : 'is-bad'}>
              <bdi dir="ltr">{pr}</bdi> ريال
            </strong>
          </p>
        </>
      ) : (
        <>
          <p className="hint">المخرج المطلوب معروف: الربح = 0. ما المدخل اللازم؟</p>
          <Stepper label="سعر الكوب" value={price} set={setPrice} min={6} max={30} step={1} unit="ريال" />
          <p className="lab-result" role="status">
            الأكواب اللازمة يوميًا = {w.fixed} ÷ ({price} − {w.cost}) ={' '}
            <strong>{Number.isFinite(need) ? `${need} كوب` : 'لا تعادل: السعر لا يغطي التكلفة'}</strong>
          </p>
        </>
      )}
      <p className="lab-note">
        «ماذا لو» تبدأ من المدخلات وترى المخرج، و«البحث عن الهدف» تبدأ من المخرج المطلوب وتحسب المدخل.
      </p>
      <Choice
        prompt="أيهما يبدأ من المخرج المطلوب؟"
        options={['ماذا لو', 'البحث عن الهدف']}
        accept={['البحث عن الهدف']}
        explain={
          <>
            <QuoteLine q={w.goalQuote} label="البحث عن الهدف:" />
            <QuoteLine q={w.whatIfQuote} label="ماذا لو:" />
          </>
        }
      />
      <LabFooter terms={L.whatIf.terms} />
    </div>
  )
}
