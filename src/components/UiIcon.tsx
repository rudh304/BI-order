import { createElement } from 'react'
import { ICON_PARTS } from '../data/icons'

// أيقونة Phosphor بوزن duotone (مساراتها مستخرجة وقت البناء)، زخرفية فقط (aria-hidden). لونها currentColor من CSS
export function UiIcon({ name, size = 22, className = '' }: { name?: string; size?: number; className?: string }) {
  const parts = name ? ICON_PARTS[name] : undefined
  if (!parts) return null
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={`ui-icon ${className}`}
    >
      {parts.map(([tag, props], i) => createElement(tag, { key: i, ...props }))}
    </svg>
  )
}
