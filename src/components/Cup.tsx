// فنجان ببخار خفيف؛ الحركة تتوقف مع تقليل الحركة
export function Cup({ size = 56 }: { size?: number }) {
  return (
    <svg className="cup" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <path className="steam s1" d="M24 20c-3-4 3-6 0-10" />
      <path className="steam s2" d="M32 20c-3-4 3-6 0-10" />
      <path className="steam s3" d="M40 20c-3-4 3-6 0-10" />
      <path className="cup-body" d="M14 26h36v10a16 16 0 0 1-16 16h-4a16 16 0 0 1-16-16z" />
      <path className="cup-handle" d="M50 30h3a6 6 0 0 1 0 12h-4" />
      <path className="cup-plate" d="M10 56h44" />
    </svg>
  )
}

