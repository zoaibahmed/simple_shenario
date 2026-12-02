import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import CountrySelector from './CountrySelector'
import { Link, useLocation } from 'react-router'
import { ArrowRight, ChevronDown, Menu, Search, ShoppingBag, User, X } from 'lucide-react'
import { useCart } from '@/context/CartContext'
import { api } from '@/lib/api'
import { activeAnnouncements } from '@/data/announcements'
import './HeaderMenu.css'



const HOUSE_LINKS = [
  ['/our-story', 'Our Story'],
  ['/our-philosophy', 'Our Philosophy'],
  ['/our-future', 'Our Future'],
  ['/founders-letter', 'Our Founder'],
] as const

const DEFAULT_ANNOUNCEMENTS = activeAnnouncements(false)

const MENU_LINKS = [
  { to: '/shop', label: 'Shop' },
  { to: '/formulation', label: 'Formulation' },
  { to: '/our-story', label: 'Our House' },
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
  const [menuEntry, setMenuEntry] = useState<string | null>(null)
  const [houseOpen, setHouseOpen] = useState(false)
  const location = useLocation()
  const menuOpen = menuEntry === location.key
  const menuRef = useRef<HTMLDivElement>(null)
  const scrollPanel = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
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

  useLayoutEffect(() => {
    if (!menuOpen) return
    const panel = menuRef.current
    const trigger = menuTrigger.current
    if (!panel?.parentElement) return

    const siblings = [...panel.parentElement.children].filter(
      (element): element is HTMLElement => element instanceof HTMLElement && element !== panel && !element.inert,
    )
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    siblings.forEach(element => { element.inert = true })
    if (scrollPanel.current) scrollPanel.current.scrollTop = 0
    closeButton.current?.focus({ preventScroll: true })

    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return
      if (event.key === 'Escape') {
        if (CSS.supports('selector(:open)') && panel.querySelector('select:open')) return
        event.preventDefault()
        setMenuEntry(null)
      }
      if (event.key !== 'Tab') return
      const controls = [...panel.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),select:not([disabled])')]
        .filter(control => control.tabIndex >= 0 && !control.closest('[inert]') && control.getClientRects().length)
      const first = controls[0]
      const last = controls.at(-1)
      const focused = document.activeElement
      if (!panel.contains(focused) || focused === (event.shiftKey ? first : last)) {
        event.preventDefault()
        const target = event.shiftKey ? last : first
        target?.focus()
      }
    }

    const onHistory = () => setMenuEntry(null)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('popstate', onHistory)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('popstate', onHistory)
      siblings.forEach(element => { element.inert = false })
      document.body.style.overflow = previousOverflow
      trigger?.focus({ preventScroll: true })
    }
  }, [menuOpen])

  function openMenu() {
    setHouseOpen(false)
    setMenuEntry(location.key)
  }

  function closeMenu() {
    setMenuEntry(null)
  }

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
                aria-haspopup="dialog"
                aria-expanded={menuOpen}
                aria-controls="store-navigation"
                onClick={openMenu}
                className="store-header-action inline-flex h-11 w-11 items-center justify-center -ml-2"
              >
                <Menu className="h-5 w-5" strokeWidth={1.25} />
              </button>
            </div>

            {/* centre: brand */}
            <Link to="/" className="store-header-brand group flex flex-col items-center" title="SHENERIO London — home">
              <span className="font-brand text-[22px] font-medium leading-none tracking-[0.28em] md:text-[26px]">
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
                className="store-header-action inline-flex h-11 w-11 items-center justify-center"
              >
                <User className="h-[18px] w-[18px]" strokeWidth={1.25} />
              </Link>
              <button
                type="button"
                aria-label="Search"
                onClick={onSearch}
                className="store-header-action inline-flex h-11 w-11 items-center justify-center"
              >
                <Search className="h-[18px] w-[18px]" strokeWidth={1.25} />
              </button>
              <button
                type="button"
                aria-label={`Open bag, ${count} item${count === 1 ? '' : 's'}`}
                onClick={openCart}
                className="store-header-action relative inline-flex h-11 w-11 items-center justify-center"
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
        id="store-navigation"
        className="nav-menu-dialog fixed inset-0 z-50 overflow-hidden bg-[hsl(var(--blush-soft))]"
        data-open={menuOpen}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        aria-hidden={!menuOpen}
        inert={!menuOpen}
      >
        {/* Softly masked skincare photography — top atmospheric veil on mobile, seamless left-to-blush dissolve on desktop */}
        <div
          aria-hidden="true"
          className="nav-menu-photo-wrap pointer-events-none absolute inset-x-0 top-0 h-[195px] md:inset-y-0 md:right-auto md:h-auto md:w-[54%]"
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
        <div className="relative z-10 store-header-row mx-auto flex h-16 max-w-[1400px] items-center justify-between px-5 md:h-20 md:px-10">
          <Link
            to="/"
            onClick={closeMenu}
            className="flex flex-col items-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[hsl(var(--ink))]"
            title="SHENERIO London — home"
          >
            <span className="font-brand text-[20px] font-medium leading-none tracking-[0.28em] md:text-[22px]">
              SHENERIO
            </span>
            <span className="mt-1 text-[8px] font-light tracking-[0.55em] text-[hsl(var(--ink-soft))]">
              LONDON
            </span>
          </Link>
          <button
            type="button"
            ref={closeButton}
            aria-label="Close menu"
            onClick={closeMenu}
            className="store-header-action inline-flex h-11 w-11 items-center justify-center"
          >
            <X className="h-5 w-5" strokeWidth={1.25} />
          </button>
        </div>

        <div className="nav-menu-scroll" ref={scrollPanel} data-lenis-prevent>
          <nav aria-label="Main navigation" className="nav-menu-links">
            {MENU_LINKS.map((item, index) => {
              const isHouse = item.label === 'Our House'
              const active = isHouse
                ? HOUSE_LINKS.some(([to]) => to === location.pathname)
                : location.pathname === item.to
              return (
                <div key={item.label} className="nav-menu-entry"
                  style={{ "--menu-order": index } as CSSProperties}>
                  {isHouse ? (
                    <>
                      <button type="button" className="nav-menu-primary" data-current={active}
                        aria-expanded={houseOpen} aria-controls="menu-house-chapters"
                        onClick={() => setHouseOpen(value => !value)}>
                        Our House <ChevronDown size={19} strokeWidth={1.35} aria-hidden="true" />
                      </button>
                      <div id="menu-house-chapters" className="nav-house-disclosure" data-open={houseOpen} inert={!houseOpen}>
                        <div>
                          <ul className="nav-house-chapters">
                            {HOUSE_LINKS.map(([to, label]) => (
                              <li key={to}><Link to={to} aria-current={location.pathname === to ? 'page' : undefined}
                                onClick={closeMenu}>{label}</Link></li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </>
                  ) : (
                    <Link className="nav-menu-primary" to={item.to} aria-current={active ? 'page' : undefined}
                      onClick={closeMenu}>{item.label}</Link>
                  )}
                </div>
              )
            })}
            <div className="nav-menu-secondary">
              <Link to="/skincare-stories" aria-current={location.pathname === '/skincare-stories' ? 'page' : undefined}
                onClick={closeMenu}>Skincare Stories</Link>
              <CountrySelector enabled={menuOpen} />
            </div>
          </nav>
        </div>
      </div>


    </>
  )
}
