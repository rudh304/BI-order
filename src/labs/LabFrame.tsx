import type { LabDef } from './registry'

// إطار المعمل (بلا صندوق): العنوان والفكرة ثم المعمل نفسه
export function LabFrame({ lab, heading = 'h3' }: { lab: LabDef; heading?: 'h2' | 'h3' }) {
  const H = heading
  return (
    <section className="lab" aria-labelledby={`lab-${lab.id}`}>
      <H id={`lab-${lab.id}`} className="lab-h">
        {lab.title}
      </H>
      <lab.Component />
    </section>
  )
}
