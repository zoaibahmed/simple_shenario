import {useLocation} from 'react-router'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { MessageCircle } from 'lucide-react'
import './StoreOverlayStyles.css'

const LiveChatDialog = lazy(() => import('./LiveChatDialog'))

export default function LiveChat() {
  const location=useLocation()
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const returnFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const launch = () => {
      if (document.querySelector('[role=dialog][aria-modal=true]:not([aria-hidden=true])')) return
      returnFocus.current = document.activeElement as HTMLElement
      setLoaded(true)
      setOpen(true)
    }
    const leave = () => setOpen(false)
    window.addEventListener('shenerio:care-open', launch)
    window.addEventListener('hashchange', leave)
    return () => {
      window.removeEventListener('shenerio:care-open', launch)
      window.removeEventListener('hashchange', leave)
    }
  }, [])

  return (
    <>
      {location.pathname!=='/checkout' && <button
        className="store-care-launcher"
        type="button"
        aria-label="Open Customer Care"
        onClick={event => {
          returnFocus.current = event.currentTarget
          setLoaded(true)
          setOpen(true)
        }}
      >
        <MessageCircle size={21} strokeWidth={1.3} />
      </button>}
      {loaded && (
        <Suspense fallback={null}>
          <LiveChatDialog
            open={open}
            onOpenChange={setOpen}
            onRestoreFocus={() => {
              if (returnFocus.current?.isConnected) {
                returnFocus.current.focus({ preventScroll: true })
                returnFocus.current = null
                return true
              }
              return false
            }}
          />
        </Suspense>
      )}
    </>
  )
}
