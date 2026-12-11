import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Topbar } from '../../components/Topbar'
import { Inline } from '../../components/Inline'
import { cards, secHref, secLabel } from '../../kitchen/data'
import { shuffle } from '../../kitchen/engine'

// بطاقة نص تُقلب: الوجه المصطلح، والظهر التعريف و(ص). بلا صندوق
export function Cards() {
  const [ch, setCh] = useState<number | null>(null)
  const [order, setOrder] = useState(() => cards.map((_, i) => i))
  const [pos, setPos] = useState(0)
  const [flipped, setFlipped] = useState(false)
  useEffect(() => {
    document.title = 'بطاقات المراجعة · المطبخ'
  }, [])

  const deck = useMemo(() => order.map((i) => cards[i]).filter((c) => ch === null || c.sec.ch === ch), [order, ch])
  const card = deck[Math.min(pos, deck.length - 1)]
  const go = (p: number) => {
    setPos((p + deck.length) % deck.length)
    setFlipped(false)
  }

  return (
    <>
      <Topbar />
      <main className="page">
        <p className="crumb">
          <Link to="/kitchen">المطبخ</Link>
        </p>
        <h1 className="page-h">بطاقات المراجعة</h1>
        <p className="muted">من جداول المصطلحات والتعريفات في ملف المدير، بنصها.</p>
        <div className="chips" role="group" aria-label="الفصل">
          {[null, 1, 2, 3, 4, 5, 6].map((c) => (
            <button
              key={String(c)}
              type="button"
              className="chip"
              aria-pressed={ch === c}
              onClick={() => {
                setCh(c)
                setPos(0)
                setFlipped(false)
              }}
            >
              {c === null ? 'كل الفصول' : `الفصل ${c}`}
            </button>
          ))}
        </div>

        {card && (
          <div className="flash" aria-live="polite">
            <p className="flash-count">
              {pos + 1} / {deck.length} · الفصل {card.sec.ch}
            </p>
            <p className="flash-front">
              <Inline text={card.front} />
            </p>
            {flipped ? (
              <div className="flash-back">
                {card.back.map((b, i) => (
                  <div key={i}>
                    {b.label && (
                      <p className="fb-label">
                        <Inline text={b.label} />
                      </p>
                    )}
                    <p>
                      <Inline text={b.text} />
                    </p>
                  </div>
                ))}
                <p className="sec-link">
                  <Link to={secHref(card.sec)}>
                    ← {secLabel(card.sec)} <span className="page-chip">{card.sec.pageLabel}</span>
                  </Link>
                </p>
              </div>
            ) : (
              <p className="muted flash-hint">تذكّري التعريف، ثم اقلبي.</p>
            )}
            <div className="actions">
              <button type="button" className="btn" onClick={() => setFlipped(!flipped)}>
                {flipped ? 'الوجه' : 'اقلبي'}
              </button>
              <button type="button" className="chip" onClick={() => go(pos - 1)}>
                → السابقة
              </button>
              <button type="button" className="chip" onClick={() => go(pos + 1)}>
                التالية ←
              </button>
              <button
                type="button"
                className="btn-text"
                onClick={() => {
                  setOrder(shuffle(order))
                  setPos(0)
                  setFlipped(false)
                }}
              >
                اخلطي
              </button>
            </div>
          </div>
        )}
      </main>
    </>
  )
}
