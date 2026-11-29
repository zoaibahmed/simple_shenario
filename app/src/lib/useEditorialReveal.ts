import { useEffect, useRef } from 'react'

// Selected image handoffs; copy remains readable before intersection.
export function useEditorialReveal() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const elements = Array.from(ref.current?.querySelectorAll<HTMLElement>('[data-editorial-reveal]') ?? [])
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    let observer: IntersectionObserver | undefined
    function prepare() {
      observer?.disconnect()
      if (preference.matches) { elements.forEach(element => delete element.dataset.reveal); return }
      observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (entry.isIntersecting) { (entry.target as HTMLElement).dataset.reveal = 'visible'; observer?.unobserve(entry.target) }
      }), { threshold: .12 })
      elements.forEach(element => { element.dataset.reveal = 'pending'; observer?.observe(element) })
    }
    prepare(); preference.addEventListener('change', prepare)
    return () => { observer?.disconnect(); preference.removeEventListener('change', prepare); elements.forEach(element => delete element.dataset.reveal) }
  }, [])
  return ref
}
