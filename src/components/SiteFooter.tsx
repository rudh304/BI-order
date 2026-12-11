// تذييل الموقع (DESIGN.md «التذييل»، مثل رَصين): هادئ في آخر كل صفحة، بلا صندوق.
import { GraduationCap, LinkedinLogo, XLogo } from '@phosphor-icons/react'
import { story } from '../story/data'

export function SiteFooter() {
  const f = story.footer
  return (
    <footer className="site-foot">
      <p className="sf-verse">
        <span>{f.verse[0]}</span>
        <span>{f.verse[1]}</span>
      </p>
      <p className="sf-poet">— {f.poet}</p>
      <p className="sf-dua">{f.dua}</p>
      <p className="sf-sign">
        <GraduationCap size={18} weight="duotone" aria-hidden="true" /> {f.name}
      </p>
      <p className="sf-links">
        <a href={f.x} target="_blank" rel="noopener noreferrer" aria-label={`حساب ${f.name} في X (نافذة جديدة)`}>
          <XLogo size={20} aria-hidden="true" />
        </a>
        <a href={f.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`حساب ${f.name} في LinkedIn (نافذة جديدة)`}>
          <LinkedinLogo size={22} aria-hidden="true" />
        </a>
      </p>
    </footer>
  )
}
