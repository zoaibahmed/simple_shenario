import { useEffect, useRef, useState } from 'react'

// Warm up alternate imagery shortly before its editorial feature enters view.
export function useNearbyMedia() {
  const ref = useRef<HTMLElement>(null)
  const [nearby, setNearby] = useState(false)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setNearby(true); observer.disconnect() }
    }, { rootMargin: '600px 0px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return { ref, nearby }
}
