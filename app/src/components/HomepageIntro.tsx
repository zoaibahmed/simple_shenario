import { useEffect, useState } from 'react'

const sessionKey = 'shenerio-home-intro'
const openingOnHome = !window.location.hash || /^#\/?(?:\?|$)/.test(window.location.hash)
let playedInDocument = false

function shouldPlay() {
  if (!openingOnHome || playedInDocument || document.hidden ||
    matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  try {
    return sessionStorage.getItem(sessionKey) !== 'seen'
  } catch {
    return true
  }
}

export default function HomepageIntro() {
  const [visible, setVisible] = useState(shouldPlay)

  useEffect(() => {
    if (!visible) return
    playedInDocument = true
    try {
      sessionStorage.setItem(sessionKey, 'seen')
    } catch {
      // The in-memory flag still prevents replay on route changes.
    }

    const dismiss = () => setVisible(false)
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const inputEvents = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'focusin']

    inputEvents.forEach(event => window.addEventListener(event, dismiss, { capture: true, passive: true }))
    document.addEventListener('visibilitychange', dismiss)
    motion.addEventListener('change', dismiss)
    // Release the overlay even if the browser skips the CSS animation.
    const timeout = window.setTimeout(dismiss, 1800)

    return () => {
      inputEvents.forEach(event => window.removeEventListener(event, dismiss, true))
      document.removeEventListener('visibilitychange', dismiss)
      motion.removeEventListener('change', dismiss)
      window.clearTimeout(timeout)
    }
  }, [visible])

  if (!visible) return null
  return (
    <div className="storefront-intro" aria-hidden="true"
      onAnimationEnd={event => {
        if (event.target === event.currentTarget) setVisible(false)
      }}>
      <div className="storefront-intro-lockup">
        <div className="storefront-intro-mask">
          <span className="storefront-intro-name font-brand">SHENERIO</span>
        </div>
        <span className="storefront-intro-city">LONDON</span>
        <p className="storefront-intro-tagline">Advanced skincare. Refined by design.</p>
      </div>
    </div>
  )
}
