import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { focusMain } from './Topbar'

// عند الانتقال لصفحة جديدة (بلا #قسم): التركيز على عنوان الصفحة، حتى لا يضيع مع الرابط الذي اختفى
export function RouteFocus() {
  const { pathname, hash } = useLocation()
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (hash) return
    requestAnimationFrame(() => focusMain('heading'))
  }, [pathname, hash])
  return null
}
