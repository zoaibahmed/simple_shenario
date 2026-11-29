import { useEffect, useRef, useState, type ReactNode } from 'react'

const listeners = new WeakMap<Element, () => void>()
let sharedObserver: IntersectionObserver | null = null

function getObserver() {
  if (sharedObserver) return sharedObserver
  sharedObserver = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const cb = listeners.get(entry.target)
          if (cb) {
            cb()
            listeners.delete(entry.target)
          }
          sharedObserver?.unobserve(entry.target)
        }
      }
    },
    { threshold: 0.12 },
  )
  return sharedObserver
}

export default function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: ReactNode
  className?: string
  delay?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = getObserver()
    listeners.set(el, () => setVisible(true))
    observer.observe(el)
    return () => {
      listeners.delete(el)
      observer.unobserve(el)
    }
  }, [])

  return (
    <div
      ref={ref}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  )
}
