import type { ComponentType } from 'react'
import { BasketLab, DecisionLab, DirtyTableLab, EtlLab, LpLab, OrderJourneyLab, WhatIfLab } from './Labs'
import { labsData } from './parts'

// المعامل السبعة بترتيب جدول «المعامل» في DESIGN.md (العنوان والفكرة منه)، وفي أي محطة يظهر كل واحد
export interface LabDef {
  id: string
  title: string
  idea: string
  stations: number[]
  Component: ComponentType
}

const spec: { id: string; stations: number[]; Component: ComponentType }[] = [
  { id: 'order-journey', stations: [2], Component: OrderJourneyLab }, // ف1–2: يحتاج ETL والمستودع ومتجر البيانات من ف2
  { id: 'etl', stations: [2], Component: EtlLab },
  { id: 'dirty-table', stations: [3], Component: DirtyTableLab },
  { id: 'basket', stations: [4], Component: BasketLab },
  { id: 'decision-table', stations: [6], Component: DecisionLab },
  { id: 'linear-programming', stations: [6], Component: LpLab },
  { id: 'what-if', stations: [6], Component: WhatIfLab },
]

export const labs: LabDef[] = spec.map((s, i) => ({ ...s, title: labsData.rows[i].title, idea: labsData.rows[i].idea }))

export const labsForStation = (n: number) => labs.filter((l) => l.stations.includes(n))
export const getLab = (id: string) => labs.find((l) => l.id === id)
