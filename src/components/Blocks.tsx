import { Link } from 'react-router-dom'
import type { Block, FlowBlock, ListBlock, NoteBlock } from '../content/types'
import { Inline, isLatin, shows } from './Inline'
import { UiIcon } from './UiIcon'
import { UI_ICONS } from '../content/icons'
import { Table } from './Table'

// data-c يستخدمه check:content لعدّ ما يظهر فعلًا في الصفحة
export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => (
        <BlockView key={i} b={b} />
      ))}
    </>
  )
}

function BlockView({ b }: { b: Block }) {
  switch (b.t) {
    case 'p':
      if (!shows(b.text)) return null
      return isLatin(b.text) ? (
        <p className="en" dir="ltr" lang="en">
          <Inline text={b.text} />
        </p>
      ) : (
        <p>
          <Inline text={b.text} />
        </p>
      )
    case 'list':
      if (b.variant === 'seq') return <SeqList b={b} />
      if (b.variant === 'tree') return <TreeList b={b} />
      return <List b={b} />
    case 'table':
      return <Table b={b} />
    case 'flow':
      return <Flow b={b} />
    case 'note':
      return <Note b={b} />
  }
}

function List({ b }: { b: ListBlock }) {
  const Tag = b.ordered ? 'ol' : 'ul'
  return (
    <Tag className={b.ordered ? 'list ordered' : 'list'}>
      {b.items.map((it, i) => (
        <li key={i} data-c="item">
          <span className="mark" aria-hidden={!b.ordered}>
            {b.ordered ? `${it.n}.` : ''}
          </span>
          <div className="item-body">
            {it.text && <Inline text={it.text} />}
            <Blocks blocks={it.children} />
          </div>
        </li>
      ))}
    </Tag>
  )
}

function SeqList({ b }: { b: ListBlock }) {
  return (
    <figure className="seq-wrap">
      {shows(b.caption) && (
        <figcaption>
          <Inline text={b.caption} />
        </figcaption>
      )}
      <ol className="seq">
        {b.items.map((it, i) => (
          <li key={i} data-c="item">
            <span className="dot">{it.n ?? i + 1}</span>
            <div className="item-body">
              <Inline text={it.text} />
              <Blocks blocks={it.children} />
            </div>
          </li>
        ))}
      </ol>
    </figure>
  )
}

function Flow({ b }: { b: FlowBlock }) {
  return (
    <figure className="seq-wrap">
      {shows(b.intro) && (
        <figcaption>
          <Inline text={b.intro} />
        </figcaption>
      )}
      <ol className="seq flow">
        {b.steps.map((s, i) => (
          <li key={i}>
            <span className="dot">{i + 1}</span>
            <div className="item-body">
              <Inline text={s} />
            </div>
          </li>
        ))}
        {b.loop && (
          <li className="loop">
            <span className="dot" aria-hidden="true">
              ↻
            </span>
            <div className="item-body">{b.loop}</div>
          </li>
        )}
      </ol>
      {b.tail && (
        <p>
          <Inline text={b.tail} />
        </p>
      )}
    </figure>
  )
}

// [شجرة] على قائمة: «الأب ← ابن · ابن»
function TreeList({ b }: { b: ListBlock }) {
  return (
    <figure className="tree">
      {shows(b.caption) && (
        <figcaption className="tree-root">
          <Inline text={b.caption} />
        </figcaption>
      )}
      <ul className="branches">
        {b.items.map((it, i) => {
          const [head, rest] = it.text.split(/\s*←\s*/, 2)
          return (
            <li key={i} className="branch" data-c="item">
              <span className="branch-label">
                <Inline text={head} />
              </span>
              {rest && (
                <ul className="leaves">
                  {rest.split(/\s*·\s*/).map((leaf, j) => (
                    <li key={j}>
                      <Inline text={leaf} />
                    </li>
                  ))}
                </ul>
              )}
              <Blocks blocks={it.children} />
            </li>
          )
        })}
      </ul>
    </figure>
  )
}

// [فخ]: عنوان «لا تخلطي» بلون التنبيه ثم النص، بلا صندوق. يُستخدم في قاعة التدريب أيضًا
export function TrapText({ text }: { text: string }) {
  return (
    <aside className="trap" aria-label="لا تخلطي">
      <p className="trap-h">
        <UiIcon name={UI_ICONS.trap} size={20} />
        لا تخلطي
      </p>
      <p>
        <Inline text={text} />
      </p>
    </aside>
  )
}

function Note({ b }: { b: NoteBlock }) {
  if (b.kind === 'trap') return <TrapText text={b.text} />
  if (b.kind === 'link')
    return (
      <p className="xref">
        <UiIcon name={UI_ICONS.link} size={18} className="xref-icon" />
        <Inline text={b.text} />{' '}
        {b.target && (
          <Link to={b.target.href} className="xref-link">
            ← انتقلي إلى {b.target.label}
          </Link>
        )}
      </p>
    )
  return (
    <p className={`aside-note ${b.kind}`}>
      <span className={b.kind === 'study' ? 'badge tag-extra' : 'badge'}>{b.kind === 'study' ? 'للتذكر · ليست من السلايدات' : 'سؤال نقاش'}</span>
      <Inline text={b.text} />
    </p>
  )
}
