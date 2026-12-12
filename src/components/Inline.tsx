import { Fragment, type ReactNode } from 'react'
import { stripPages } from '../content/pages'

// المعادلات والرموز: 6σ وDMAIC، ومعادلات البرمجة الخطية، وصيغ Excel. تُعرض بخط أحادي ومعزولة LTR
const FORMULA =
  /\d*σ|DMAIC|=[A-Z]+\([^)]*\)|=[A-Z]+\d+[*/]\d+|(?:Max Z = )?\d*X[₁₂](?:\s*[+,]\s*\d*X[₁₂])*(?:\s*[≤≥=]\s*\d+(?:\.\d+)?)?/g

// مقطع إنجليزي داخل سطر عربي يُعزل باتجاه يساري حتى لا تقفز علامة الاستفهام والنقاط لطرفه الآخر
const LATIN_RUN = /[A-Za-z$][A-Za-z0-9 .,'’&$%/\-:+=#]*[A-Za-z0-9%#](?:\?)?|[A-Za-z]/g

// يقسم النص على تعبير: ما يطابقه يمر بـhit، والباقي بـrest
function splitBy(text: string, re: RegExp, hit: (s: string, k: number) => ReactNode, rest: (s: string, k: number) => ReactNode[] | string) {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(re)) {
    const i = m.index!
    if (i > last) out.push(...[rest(text.slice(last, i), last)].flat())
    out.push(hit(m[0], i))
    last = i + m[0].length
  }
  if (last < text.length) out.push(...[rest(text.slice(last), last)].flat())
  return out
}

const formula = (s: string, k: number) => (
  <code key={`f${k}`} className="formula" dir="ltr">
    {s}
  </code>
)

// داخل سطر عربي: المعادلات أولًا، ثم المصطلحات الإنجليزية
const mixed = (text: string) =>
  splitBy(text, FORMULA, formula, (s, base) =>
    splitBy(
      s,
      LATIN_RUN,
      (t, k) => (
        <bdi key={`e${base}-${k}`} dir="ltr" className="en">
          {t}
        </bdi>
      ),
      (t) => t,
    ),
  )

// سطر إنجليزي كله: المعادلات فقط تُميَّز
const latinOnly = (text: string) => splitBy(text, FORMULA, formula, (s) => s)

// ** للغامق فقط، كما في ملفات المحتوى
function bold(text: string, run: (p: string) => ReactNode) {
  return text.split('**').map((p, i) => (i % 2 ? <strong key={i}>{run(p)}</strong> : <Fragment key={i}>{run(p)}</Fragment>))
}

// نص سطري. أرقام الصفحات لا تُعرض أبدًا (للربط الداخلي فقط)، والنص الإنجليزي كله يُعزل كوحدة واحدة
export function Inline({ text }: { text: string }) {
  const t = stripPages(text)
  if (!t) return null
  if (isLatin(t)) return <bdi dir="ltr">{bold(t, latinOnly)}</bdi>
  return <>{bold(t, mixed)}</>
}

// هل يبقى شيء يُعرض بعد حذف أرقام الصفحات؟
export const shows = (text?: string): text is string => !!text && stripPages(text) !== ''

export const plain = (s: string) => stripPages(s).replace(/\*\*/g, '')

// سطر بلا حروف عربية = سطر إنجليزي يُعرض من اليسار
export const isLatin = (s: string) => !/[؀-ۿ]/.test(s) && /[A-Za-z]/.test(s)
