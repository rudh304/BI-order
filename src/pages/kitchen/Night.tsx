import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Topbar } from '../../components/Topbar'
import { byId, items } from '../../kitchen/data'
import { shuffle } from '../../kitchen/engine'
import { QuizRunner } from '../../kitchen/Quiz'
import { useKitchen } from '../../kitchen/store'
import type { Item } from '../../kitchen/types'
import { TrapsList } from './Traps'

type Part = 'traps' | 'mistakes' | 'orders'

// ليلة الاختبار: الفخاخ + أخطائي المتبقية (كلها، مستحقة أو لا) + التسلسلات (order) فقط
export function Night() {
  const { deck } = useKitchen()
  const [part, setPart] = useState<Part>('traps')
  const [round, setRound] = useState<Item[] | null>(null)
  const [n, setN] = useState(0)
  useEffect(() => {
    document.title = 'ليلة الاختبار · قاعة التدريب'
  }, [])

  const remaining = Object.keys(deck).flatMap((id) => byId.get(id) ?? [])
  const orders = items.filter((q) => q.type === 'order')
  const open = (p: Part) => {
    setPart(p)
    setRound(p === 'mistakes' ? shuffle(remaining) : p === 'orders' ? shuffle(orders) : null)
    setN(n + 1)
  }

  const tabs: { p: Part; label: string }[] = [
    { p: 'traps', label: 'الفخاخ' },
    { p: 'mistakes', label: `أخطائي المتبقية (${remaining.length})` },
    { p: 'orders', label: `التسلسلات (${orders.length})` },
  ]

  return (
    <>
      <Topbar />
      <main className="page">
        <p className="crumb">
          <Link to="/kitchen">قاعة التدريب</Link>
        </p>
        <h1 className="page-h">ليلة الاختبار</h1>
        <div className="chips" role="tablist">
          {tabs.map((t) => (
            <button key={t.p} type="button" role="tab" className="chip" aria-selected={part === t.p} onClick={() => open(t.p)}>
              {t.label}
            </button>
          ))}
        </div>
        <div role="tabpanel" className="night-panel">
          {part === 'traps' && <TrapsList practice={false} />}
          {part === 'mistakes' &&
            (remaining.length ? (
              <QuizRunner key={n} items={round ?? []} onRestart={() => open('mistakes')} />
            ) : (
              <p>لا أخطاء متبقية.</p>
            ))}
          {part === 'orders' && <QuizRunner key={n} items={round ?? []} onRestart={() => open('orders')} />}
        </div>
      </main>
    </>
  )
}
