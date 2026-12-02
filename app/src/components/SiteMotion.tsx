import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

let scrollEngine: Lenis | null = null
const positions = new Map<string, number>()
export default function SiteMotion() {
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)'), mouse = matchMedia('(pointer:fine)')
    const setup = () => {
      scrollEngine?.destroy(); scrollEngine = null
      if (!preference.matches && mouse.matches) scrollEngine = new Lenis({ autoRaf:true, lerp:.11, smoothWheel:true, syncTouch:false, anchors:false, prevent:node=>Boolean(node.closest('[role="dialog"],textarea,select,[data-lenis-prevent]')) })
      syncModal()
    }
    const syncModal = () => {
      const blocked = Boolean(document.querySelector('[role="dialog"][aria-modal="true"]:not([aria-hidden="true"])')) || getComputedStyle(document.body).overflow === 'hidden'
      if (blocked) scrollEngine?.stop(); else scrollEngine?.start()
    }
    setup()
    const observer = new MutationObserver(syncModal)
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-hidden','aria-modal']})
    const bodyObserver = new MutationObserver(syncModal)
    bodyObserver.observe(document.body,{attributes:true,attributeFilter:['style']})
    preference.addEventListener('change',setup); mouse.addEventListener('change',setup)
    const previous = history.scrollRestoration; history.scrollRestoration = 'manual'
    return () => { observer.disconnect(); bodyObserver.disconnect(); preference.removeEventListener('change',setup); mouse.removeEventListener('change',setup); scrollEngine?.destroy(); scrollEngine=null; history.scrollRestoration=previous }
  },[])
  return null
}
export function RouteEntrance({children}:{children:ReactNode}) {
  const location = useLocation()
  const navigation = useNavigationType()
  const node = useRef<HTMLDivElement>(null)
  const pathname = useRef(location.pathname)

  useLayoutEffect(() => {
    const element = node.current
    if (!element) return
    const entryKey = [location.key, location.pathname, location.hash].join('|')
    const headingChanged = pathname.current !== location.pathname
    pathname.current = location.pathname
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let anchorId = location.hash.slice(1)
    try {
      anchorId = decodeURIComponent(anchorId)
    } catch {
      // Invalid escapes can still refer to a literal element ID.
    }
    const anchor = anchorId ? document.getElementById(anchorId) : null
    const offset = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--storefront-offset')) || 116
    const top = anchor ? anchor.getBoundingClientRect().top + scrollY - offset - 20
      : navigation === 'POP' ? positions.get(entryKey) ?? 0 : 0
    if (scrollEngine) scrollEngine.scrollTo(top, { immediate: true, force: true })
    else window.scrollTo({ top, behavior: 'instant' })

    let animation: Animation | undefined
    if (headingChanged && navigation !== 'POP' && !anchor) {
      const heading = element.querySelector<HTMLElement>('h1')
      heading?.setAttribute('tabindex', '-1')
      heading?.focus({ preventScroll: true })
      if (!motion.matches && element.animate) {
        animation = element.animate([{ opacity: .36 }, { opacity: 1 }], {
          duration: 330, easing: 'cubic-bezier(.22, .61, .36, 1)',
        })
      }
    }
    const cancel = () => animation?.cancel()
    if (animation) motion.addEventListener('change', cancel)
    return () => {
      positions.set(entryKey, window.scrollY)
      motion.removeEventListener('change', cancel)
      cancel()
    }
  }, [location.key, location.pathname, location.hash, navigation])

  return <div ref={node} className="route-content">{children}</div>
}
