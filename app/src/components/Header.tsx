import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ArrowRight, Menu, Search, ShoppingBag, User, X } from 'lucide-react'
import { useCart } from '@/context/CartContext'
import { api } from '@/lib/api'
import { activeAnnouncements } from '@/data/announcements'



const DEFAULT_ANNOUNCEMENTS = activeAnnouncements(false)

const MENU_LINKS = [
  { to: '/shop', label: 'Shop' },
  { to: '/formulation', label: 'Formulation' },
  { to: '/our-philosophy', label: 'Our Philosophy' },
  { to: '/the-ritual', label: 'The Ritual' },
  { to: '/journal', label: 'The Journal' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
]

function AnnouncementBar() {
  const [ANNOUNCEMENTS,setAnnouncements]=useState<{text:string;to:string;category:string}[]>(DEFAULT_ANNOUNCEMENTS)
  useEffect(()=>{let active=true;void api<{items:{text:string;url:string;name:string}[]}>('/content/announcements').then(value=>{if(active&&value.items.length)setAnnouncements(value.items.slice(0,4).map(item=>({text:item.text,to:item.url||'/shop',category:item.name||'Announcement'})))}).catch(()=>{});return()=>{active=false}},[])
  const [index, setIndex] = useState(0)
  const [interacting, setInteracting] = useState(false)
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (interacting || reduced || ANNOUNCEMENTS.length < 2) return
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex(value => (value + 1) % ANNOUNCEMENTS.length)
    }, 4500)
    return () => window.clearInterval(timer)
  }, [interacting, reduced, ANNOUNCEMENTS.length])

  return (
    <div
      className="bg-[hsl(var(--ink))] text-white"
      onMouseEnter={() => setInteracting(true)}
      onMouseLeave={() => setInteracting(false)}
      onFocusCapture={() => setInteracting(true)}
      onBlurCapture={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false)
      }}
    >
      <div className="relative mx-auto flex h-9 max-w-[1400px] items-center justify-center px-12">
        {ANNOUNCEMENTS.map((announcement, i) => (
          <Link
            key={announcement.text}
            to={announcement.to}
            aria-hidden={i !== index}
            tabIndex={i === index ? 0 : -1}
            className={`absolute left-3 right-[96px] truncate text-center text-[10px] tracking-luxe-sm transition-opacity duration-700 hover:opacity-70 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none md:left-[152px] md:right-[152px] ${i === index ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
          >
            {announcement.text.toUpperCase()}
          </Link>
        ))}
        <div className="absolute right-3 flex items-center">
          {ANNOUNCEMENTS.map((announcement, i) => (
            <button
              key={announcement.category}
              type="button"
              aria-label={`Show ${announcement.category} announcement`}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
              className="hidden h-8 w-7 items-center justify-center focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-white md:flex"
            >
              <span className={`h-[3px] w-[3px] rounded-full transition-colors duration-300 ${i === index ? 'bg-white/70' : 'bg-white/25 hover:bg-white/50'}`} />
            </button>
          ))}
          <button
            type="button"
            aria-label="Next announcement"
            onClick={() => setIndex(value => (value + 1) % ANNOUNCEMENTS.length)}
            className="flex h-11 w-11 items-center justify-center opacity-70 transition-opacity duration-200 hover:opacity-100 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-white md:hidden"
          >
            <ArrowRight size={12} strokeWidth={1.25} />
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Header({ onSearch }: { onSearch: () => void }) {
  const { count, openCart } = useCart()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const menuRef = useRef<HTMLDivElement>(null)
  const menuTrigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    const raf = window.requestAnimationFrame(onScroll)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen) return
    const panel = menuRef.current
    const trigger = menuTrigger.current
    const focusTimer = window.setTimeout(() => panel?.querySelector<HTMLElement>('button')?.focus(), 50)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
      if (event.key === 'Tab' && panel) {
        const controls = Array.from(panel.querySelectorAll<HTMLElement>('a[href],button'))
        const first = controls[0]
        const last = controls.at(-1)
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last?.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first?.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener('keydown', onKey)
      trigger?.focus({ preventScroll: true })
    }
  }, [menuOpen])

  return (
    <>
      <div className="fixed inset-x-0 top-0 z-40">
        <AnnouncementBar />
        <header
          className={`transition-all duration-300 ${scrolled ? 'bg-white/95 shadow-[0_1px_0_0_hsl(var(--border))] backdrop-blur-sm' : 'bg-white'
            }`}
        >
          <div className="store-header-row relative mx-auto flex h-16 max-w-[1400px] items-center justify-between px-5 md:h-20 md:px-10">
            {/* left: menu icon */}
            <div className="flex flex-1 items-center">
              <button
                type="button"
                aria-label="Open menu"
                ref={menuTrigger}
                onClick={() => setMenuOpen(true)}
                className="inline-flex h-11 w-11 items-center justify-center -ml-2 transition-opacity duration-300 hover:opacity-50"
              >
                <Menu className="h-5 w-5" strokeWidth={1.25} />
              </button>
            </div>

            {/* centre: brand */}
            <Link to="/" className="store-header-brand group flex flex-col items-center" title="SHENERIO London — home">
              <span className="font-display text-[22px] font-medium leading-none tracking-[0.28em] md:text-[26px]">
                SHENERIO
              </span>
              <span className="mt-1 text-[9px] font-light tracking-[0.55em] text-[hsl(var(--ink-soft))] transition-opacity duration-300 group-hover:opacity-60">
                LONDON
              </span>
            </Link>

            {/* right: account, search, bag */}
            <div className="flex flex-1 items-center justify-end gap-1 md:gap-3">
              <Link
                to="/account"
                aria-label="Account"
                className="inline-flex h-11 w-11 items-center justify-center transition-opacity duration-300 hover:opacity-50"
              >
                <User className="h-[18px] w-[18px]" strokeWidth={1.25} />
              </Link>
              <button
                type="button"
                aria-label="Search"
                onClick={onSearch}
                className="inline-flex h-11 w-11 items-center justify-center transition-opacity duration-300 hover:opacity-50"
              >
                <Search className="h-[18px] w-[18px]" strokeWidth={1.25} />
              </button>
              <button
                type="button"
                aria-label={`Open bag, ${count} item${count === 1 ? '' : 's'}`}
                onClick={openCart}
                className="relative inline-flex h-11 w-11 items-center justify-center transition-opacity duration-300 hover:opacity-50"
              >
                <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.25} />
                {count > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[hsl(var(--ink))] px-1 text-[9px] font-medium text-white">
                    {count}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>
      </div>

      {/* full-screen editorial menu — all viewports */}
      <div
        ref={menuRef}
        className={`nav-menu-dialog fixed inset-0 z-50 overflow-hidden bg-[hsl(var(--blush-soft))] transition-[opacity,visibility] duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          menuOpen ? 'visible opacity-100' : 'invisible opacity-0'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        aria-hidden={!menuOpen}
      >
        {/* Softly masked skincare photography — top atmospheric veil on mobile, seamless left-to-blush dissolve on desktop */}
        <div
          aria-hidden="true"
          className={`nav-menu-photo-wrap pointer-events-none absolute inset-x-0 top-0 h-[195px] transition-[opacity,transform] duration-[580ms] ease-[cubic-bezier(0.22,1,0.36,1)] md:inset-y-0 md:right-auto md:h-auto md:w-[54%] ${
            menuOpen ? 'scale-100 opacity-55 delay-[70ms] md:opacity-100' : 'scale-[1.02] opacity-0 delay-0'
          }`}
        >
          <picture>
            <source
              type="image/webp"
              srcSet="/assets/hero-still-2-768.webp 768w, /assets/hero-still-2-1600.webp 1600w"
              sizes="(max-width: 767px) 100vw, 54vw"
            />
            <img
              src="/assets/hero-still-2.jpg"
              alt=""
              width="2048"
              height="1152"
              loading="eager"
              fetchPriority="low"
              decoding="async"
              className="h-full w-full object-cover object-center"
            />
          </picture>
          <div className="absolute inset-0 bg-[hsl(var(--blush-soft))]/25 md:bg-gradient-to-r md:from-[hsl(var(--blush-soft))]/10 md:via-transparent md:to-[hsl(var(--blush-soft))]" />
        </div>

        {/* Top header bar inside overlay — immediate availability */}
        <div className="relative z-10 store-header-row relative mx-auto flex h-16 max-w-[1400px] items-center justify-between px-5 md:h-20 md:px-10">
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="flex flex-col items-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[hsl(var(--ink))]"
            title="SHENERIO London — home"
          >
            <span className="font-display text-[20px] font-medium leading-none tracking-[0.28em] md:text-[22px]">
              SHENERIO
            </span>
            <span className="mt-1 text-[8px] font-light tracking-[0.55em] text-[hsl(var(--ink-soft))]">
              LONDON
            </span>
          </Link>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="inline-flex h-11 w-11 items-center justify-center transition-opacity duration-300 hover:opacity-55 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[hsl(var(--ink))]"
          >
            <X className="h-5 w-5" strokeWidth={1.25} />
          </button>
        </div>

        {/* Navigation links positioned cleanly over SHENERIO blush background on the right */}
        <div className="relative z-10 mx-auto grid h-[calc(100%-4rem)] max-w-[1400px] items-center overflow-y-auto px-6 pb-10 pt-4 md:h-[calc(100%-5rem)] md:grid-cols-12 md:px-10 md:py-8">
          <nav aria-label="Menu" className="flex flex-col md:col-span-5 md:col-start-7 lg:col-span-5 lg:col-start-8">
            {MENU_LINKS.map((item, i) => {
              const active = location.pathname === item.to
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                  style={{ transitionDelay: menuOpen ? `${90 + i * 60}ms` : '0ms' }}
                  className={`group flex items-baseline gap-5 border-b border-[hsl(var(--ink))]/12 py-3.5 transition-[opacity,transform] duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[hsl(var(--ink))] md:py-4 ${
                    menuOpen ? 'translate-y-0 opacity-100' : 'translate-y-[10px] opacity-0'
                  }`}
                >
                  <span className="w-5 shrink-0 text-[10px] tracking-luxe-sm text-[hsl(var(--ink-soft))] tabular-nums">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="relative inline-block font-display text-[28px] font-light leading-[1.2] tracking-[0.02em] text-[hsl(var(--ink))] transition-opacity duration-300 group-hover:opacity-60 sm:text-[32px] md:text-[36px]">
                    {item.label}
                    <span
                      aria-hidden="true"
                      className={`absolute -bottom-0.5 left-0 h-px w-full origin-left bg-[hsl(var(--ink))]/45 transition-transform duration-300 ease-out ${
                        active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                      }`}
                    />
                  </span>
                </Link>
              )
            })}
          </nav>
        </div>
      </div>


    </>
  )
}
