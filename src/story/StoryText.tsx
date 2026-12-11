import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { Inline } from '../components/Inline'
import type { Segment, ToolRef } from './types'

// سطر «الأداة» كما في STORY.md، وكل رقم قسم فيه رابط إلى القسم بمعرّفه s-X-Y
export function ToolLine({ tool, refs }: { tool: string; refs: ToolRef[] }) {
  const parts = tool.split(/(\(\d\.\d+(?:،\s*\d\.\d+)*\))/)
  return (
    <p className="tool-line">
      <span className="tool-label">الأداة:</span>{' '}
      {parts.map((p, i) => {
        const group = p.match(/^\((.+)\)$/)
        if (!group) return <Inline key={i} text={p} />
        const nums = group[1].split(/،\s*/)
        return (
          <Fragment key={i}>
            (
            {nums.map((num, k) => {
              const r = refs.find((x) => x.num === num)!
              return (
                <Fragment key={num}>
                  {k > 0 && '، '}
                  <Link to={`/manager/${r.ch}#${r.id}`} className="tool-ref" aria-label={`افتحي القسم ${num} في ملف المدير`}>
                    {num}
                  </Link>
                </Fragment>
              )
            })}
            )
          </Fragment>
        )
      })}
    </p>
  )
}

// فاتورة طلب سارة بخط اليد: كلماتها مقتطفة حرفيًا من المقطع الأول في المحطة 1، بلا أسعار ولا إضافات
export function SaraInvoice() {
  return (
    <figure className="invoice" aria-label="فاتورة طلب سارة">
      <p className="hand">7:42 صباحًا · سارة</p>
      <p className="hand">لاتيه</p>
      <p className="hand">كرواسون</p>
      <p className="hand">بالبطاقة</p>
    </figure>
  )
}

export function SegmentView({ s, invoice = false }: { s: Segment; invoice?: boolean }) {
  return (
    <div className="segment">
      <p className="segment-text">
        <Inline text={s.text} />
      </p>
      {invoice && <SaraInvoice />}
      <ToolLine tool={s.tool} refs={s.refs} />
    </div>
  )
}
