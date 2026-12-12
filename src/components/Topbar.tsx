import type { MouseEvent, ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'

// ينقل التركيز إلى المحتوى الرئيسي (لوحة المفاتيح وقارئ الشاشة)
export function focusMain(target: 'main' | 'heading' = 'main') {
  const main = document.querySelector('main')
  if (!main) return
  const el = (target === 'heading' && main.querySelector<HTMLElement>('h1')) || main
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: target === 'heading' })
}

// شريط علوي ثابت: الرحلة، وملف المدير وقاعة التدريب المفتوحان دائمًا
export function Topbar({ children }: { children?: ReactNode }) {
  const { pathname } = useLocation()
  const skip = (e: MouseEvent) => {
    e.preventDefault()
    focusMain()
  }
  return (
    <div className="topbar">
      <a href="#main" className="skip-link" onClick={skip}>
        تخطّي إلى المحتوى
      </a>
      <div className="topbar-in">
        <nav className="topnav" aria-label="الأقسام الرئيسية">
          <NavLink to="/" end className={({ isActive }) => (isActive || pathname.startsWith('/station') ? 'active' : '')}>
            الرحلة
          </NavLink>
          <NavLink to="/manager">ملف المدير</NavLink>
          <NavLink to="/kitchen">قاعة التدريب</NavLink>
        </nav>
        <span className="topbar-extra">{children}</span>
      </div>
    </div>
  )
}
