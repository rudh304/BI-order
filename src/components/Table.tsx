import { useState } from 'react'
import type { TableBlock } from '../content/types'
import { Inline, plain, shows } from './Inline'

// على الشاشة الضيقة يصير كل صف كتلة، وكل خلية تحمل اسم عمودها (CSS)، دون حذف عمود
export function Table({ b }: { b: TableBlock }) {
  if (b.variant === 'tree') return <TreeTable b={b} />
  return <GridTable b={b} />
}

function GridTable({ b }: { b: TableBlock }) {
  const compare = b.variant === 'compare'
  const [hidden, setHidden] = useState<Set<number>>(new Set())
  const [shown, setShown] = useState<Set<string>>(new Set())

  const toggle = (c: number) => {
    const next = new Set(hidden)
    if (next.has(c)) next.delete(c)
    else next.add(c)
    setHidden(next)
    setShown(new Set())
  }
  const hideable = b.head.map((h, c) => (h ? c : -1)).filter((c) => c >= 0)

  return (
    <figure className={`table-wrap${compare ? ' compare' : ''}`}>
      {shows(b.caption) && (
        <figcaption>
          <Inline text={b.caption} />
        </figcaption>
      )}
      {compare && (
        <div className="colbar" role="group" aria-label="إخفاء عمود لاختبار نفسك">
          <span className="colbar-label">اختبري نفسك: أخفي عمودًا</span>
          {hideable.map((c) => (
            <button key={c} type="button" className="chip" aria-pressed={hidden.has(c)} onClick={() => toggle(c)}>
              {hidden.has(c) ? 'أظهري' : 'أخفي'} «{plain(b.head[c])}»
            </button>
          ))}
        </div>
      )}
      {/* جدول القرار إنجليزي كما في السلايد، فيُعرض من اليسار بترتيب أعمدته */}
      <table className={`tbl${b.variant === 'grid' ? ' grid' : ''}`} dir={b.variant === 'grid' ? 'ltr' : undefined}>
        <thead>
          <tr>
            {b.head.map((h, c) => (
              <th key={c} scope="col">
                <Inline text={h} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {b.rows.map((row, r) => {
            const group = b.variant === 'grid' && row.slice(1).every((c) => !c)
            return (
              <tr key={r} data-row={`${b.id}:${r}`} className={group ? 'group' : undefined}>
                {row.map((cell, c) => {
                  const key = `${r}:${c}`
                  const isHidden = hidden.has(c) && !shown.has(key)
                  const label = plain(b.head[c])
                  return (
                    <td key={c} data-label={label} className={!label ? 'lead' : undefined}>
                      {isHidden ? (
                        <button
                          type="button"
                          className="reveal"
                          aria-label={`اكشفي: ${label}`}
                          onClick={() => setShown(new Set(shown).add(key))}
                        >
                          اكشفي
                        </button>
                      ) : (
                        <Inline text={cell} />
                      )}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </figure>
  )
}

// [شجرة] على جدول: كل عمود فرع، وخلاياه أوراقه
function TreeTable({ b }: { b: TableBlock }) {
  return (
    <figure className="tree">
      {shows(b.caption) && (
        <figcaption className="tree-root">
          <Inline text={b.caption} />
        </figcaption>
      )}
      <ul className="branches cols">
        {b.head.map((h, c) => (
          <li key={c} className="branch">
            <span className="branch-label">
              <Inline text={h} />
            </span>
            <ul className="leaves">
              {b.rows.map((row, r) =>
                row[c] ? (
                  <li key={r} data-row={`${b.id}:${r}`}>
                    <Inline text={row[c]} />
                  </li>
                ) : null,
              )}
            </ul>
          </li>
        ))}
      </ul>
    </figure>
  )
}
