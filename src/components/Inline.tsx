import { Fragment, type ReactNode } from 'react'

// مقطع إنجليزي داخل سطر عربي يُعزل باتجاه يساري حتى لا تقفز علامة الاستفهام والنقاط لطرفه الآخر
const LATIN_RUN = /[A-Za-z$][A-Za-z0-9 .,'’&$%/\-:+=#]*[A-Za-z0-9%#](?:\?)?|[A-Za-z]/g

function withLatin(text: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of text.matchAll(LATIN_RUN)) {
    const i = m.index!
    if (i > last) out.push(text.slice(last, i))
    out.push(
      <bdi key={i} dir="ltr">
        {m[0]}
      </bdi>,
    )
    last = i + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

// ** للغامق فقط، كما في ملفات المحتوى
function bold(text: string, run: (p: string) => ReactNode) {
  return text.split('**').map((p, i) => (i % 2 ? <strong key={i}>{run(p)}</strong> : <Fragment key={i}>{run(p)}</Fragment>))
}

// نص سطري؛ النص الإنجليزي كله يُعزل كوحدة واحدة
export function Inline({ text }: { text: string }) {
  if (isLatin(text)) return <bdi dir="ltr">{bold(text, (p) => p)}</bdi>
  return <>{bold(text, withLatin)}</>
}

export const plain = (s: string) => s.replace(/\*\*/g, '')

// سطر بلا حروف عربية = سطر إنجليزي يُعرض من اليسار
export const isLatin = (s: string) => !/[؀-ۿ]/.test(s) && /[A-Za-z]/.test(s)
