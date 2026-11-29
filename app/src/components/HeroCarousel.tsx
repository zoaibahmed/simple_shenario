import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { useCampaignMotionPaused } from '@/lib/campaignMotion'
import './HeroCarousel.css'

const TRANSITION_MS = 800
const HOLD_MS = 3000

const CAMPAIGNS = [
  {
    id: 'skin',
    nav: 'THE SKIN',
    eyebrow: 'LIGHT. TEXTURE. RITUAL.',
    title: 'THE ART OF ELEVATED SKINCARE.',
    description: 'Thoughtful formulation. Contemporary luxury. A more considered skincare ritual.',
    cta: 'DISCOVER THE COLLECTION',
    to: '/shop',
  },
  {
    id: 'formulation',
    nav: 'THE FORMULATION',
    eyebrow: 'THE LUMICLEAR COLLECTION',
    title: 'THOUGHTFUL INGREDIENTS.',
    description: 'Two complementary essentials. One considered skincare ritual.',
    cta: 'EXPLORE FORMULATION',
    to: '/formulation',
  },
  {
    id: 'ritual',
    nav: 'THE RITUAL',
    eyebrow: 'THE BEAUTY OF EVERYDAY CARE',
    title: 'MAKE EVERYDAY CARE A RITUAL.',
    description: 'Treat with Lumiclear Target Serum. Nourish with Lumiclear Radiance Cream.',
    cta: 'DISCOVER THE RITUAL',
    to: '/the-ritual',
  },
] as const

type Phase = 'opening' | 'idle' | 'entering'

export default function HeroCarousel() {
  const [index, setIndex] = useState(0)
  const [previous, setPrevious] = useState<number | null>(null)
  const [phase, setPhase] = useState<Phase>('opening')
  const paused = useCampaignMotionPaused()
  const [ready,setReady] = useState(false)
  const [nearby,setNearby] = useState(true)
  const [overlay,setOverlay] = useState(false)
  const scene = useRef<HTMLElement>(null)
  const [hovered, setHovered] = useState(false)
  const [pressing, setPressing] = useState(false)
  const [focused, setFocused] = useState(false)
  const interacting = hovered || pressing || focused
  const [pageVisible, setPageVisible] = useState(() => !document.hidden)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const dwell = useRef({ index: 0, remaining: HOLD_MS })
  useEffect(() => {
    const element=scene.current
    if(!element)return
    let active=true
    // Do not reveal a later campaign before its existing photography has decoded.
    const imageReady=Promise.allSettled(Array.from(element.querySelectorAll('img'),photograph=>photograph.decode()))
    void Promise.allSettled([imageReady,document.fonts.ready]).then(()=>{if(active){performance.mark('shenerio-campaign-ready');setReady(true)}})
    const visibility=new IntersectionObserver(([entry])=>setNearby(entry.isIntersecting&&entry.intersectionRatio>.2),{threshold:[0,.2]})
    visibility.observe(element)
    const modals=new MutationObserver(()=>setOverlay(Boolean(document.querySelector('[role=dialog][aria-modal=true]:not([aria-hidden=true])'))))
    modals.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-hidden','data-state']})
    const release=()=>setPressing(false)
    window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
    return()=>{active=false;visibility.disconnect();modals.disconnect();window.removeEventListener('pointerup',release);window.removeEventListener('pointercancel',release)}
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setReducedMotion(media.matches)
    const updateVisibility = () => setPageVisible(!document.hidden)
    media.addEventListener('change', updatePreference)
    document.addEventListener('visibilitychange', updateVisibility)
    return () => {
      media.removeEventListener('change', updatePreference)
      document.removeEventListener('visibilitychange', updateVisibility)
    }
  }, [])

  const go = useCallback((requested: number) => {
    const next = ((requested % CAMPAIGNS.length) + CAMPAIGNS.length) % CAMPAIGNS.length
    if (next === index) return

    if (reducedMotion) {
      setPrevious(null)
      setIndex(next)
      setPhase('idle')
      return
    }

    setPrevious(index)
    setIndex(next)
    setPhase('entering')
  }, [index, reducedMotion])

  // Start the transition clock after React commits the scene and CSS reveal.
  useLayoutEffect(() => {
    if (!ready || phase === 'idle') return
    const timer = window.setTimeout(() => {
      setPrevious(null)
      setPhase('idle')
    }, reducedMotion ? 0 : TRANSITION_MS)
    return () => window.clearTimeout(timer)
  }, [ready, phase, index, reducedMotion])

  const autoplayActive = ready && nearby && !overlay && !paused && !interacting && !reducedMotion && pageVisible
  useLayoutEffect(() => {
    const clock = dwell.current
    if (clock.index !== index) { clock.index = index; clock.remaining = HOLD_MS }
    if (phase !== 'idle') { clock.remaining = HOLD_MS; return }
    if (!autoplayActive) return
    const duration = clock.remaining, started = performance.now()
    const timer = window.setTimeout(() => go(index + 1), duration)
    return () => {
      window.clearTimeout(timer)
      clock.remaining = Math.max(0, duration - (performance.now() - started))
    }
  }, [index, phase, autoplayActive, go])

  const navigateWithKeyboard = (event: React.KeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null
    if (event.key === 'ArrowRight') next = (index + 1) % CAMPAIGNS.length
    if (event.key === 'ArrowLeft') next = (index + CAMPAIGNS.length - 1) % CAMPAIGNS.length
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = CAMPAIGNS.length - 1
    if (next === null) return
    event.preventDefault()
    go(next)
    document.getElementById(`hero-campaign-tab-${next}`)?.focus()
  }

  return (
    <section
      ref={scene}
      className="hero-carousel"
      aria-roledescription="carousel"
      aria-label="SHENERIO campaigns"
      data-index={index}
      data-phase={phase}
      data-autoplay={autoplayActive ? 'active' : 'paused'}
      data-ready={ready}
      data-opening={ready && phase === 'opening'}
      data-hold-ms={HOLD_MS}
      data-transition-ms={TRANSITION_MS}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setHovered(true)
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setHovered(false)
      }}
      onPointerDown={() => setPressing(true)}
      onPointerUp={() => setPressing(false)}
      onPointerCancel={() => setPressing(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
    >
      <div className="hero-campaigns">
        {CAMPAIGNS.map((campaign, campaignIndex) => {
          const isCurrent = campaignIndex === index
          const isPrevious = campaignIndex === previous
          const Heading = campaignIndex === 0 ? 'h1' : 'h2'
          return (
            <div
              key={campaign.id}
              id={`hero-campaign-panel-${campaignIndex}`}
              className={`hero-slide hero-slide--${campaign.id}${isCurrent ? ' is-current' : ''}${isPrevious ? ' is-previous' : ''}`}
              role="tabpanel"
              aria-labelledby={`hero-campaign-tab-${campaignIndex}`}
              aria-hidden={!isCurrent}
              inert={!isCurrent}
            >
              <div className="hero-visual">
                {campaign.id === 'formulation' ? (
                  <div className="hero-product-stage">
                    <img className="hero-setting" src="/assets/hero-formulation-set.webp" alt="" aria-hidden="true" />
                    <span className="hero-ground-shadow hero-ground-shadow--serum" aria-hidden="true" />
                    <span className="hero-ground-shadow hero-ground-shadow--cream" aria-hidden="true" />
                    <img
                      className="hero-product hero-product--serum"
                      src="/assets/hero-serum-pack.webp"
                      alt="Lumiclear Target Serum in official pink glass packaging"
                    />
                    <img
                      className="hero-product hero-product--cream"
                      src="/assets/hero-cream-pack.webp"
                      alt="Lumiclear Radiance Cream in official pink glass packaging"
                    />
                  </div>
                ) : (
                  <picture className="hero-picture">
                    {campaign.id === 'skin' && (
                      <source media="(max-width: 767px)" srcSet="/assets/campaign-daylight-640.webp 640w, /assets/campaign-daylight-1000.webp 1000w" sizes="100vw" />
                    )}
                    <img
                      className="hero-photograph"
                      src={campaign.id === 'skin' ? '/assets/campaign-daylight-1600.webp' : '/assets/hero-ritual.webp'}
                      width={campaign.id === 'skin' ? 1600 : 1200}
                      height={campaign.id === 'skin' ? 2400 : 1200}
                      fetchPriority={campaign.id === 'skin' ? 'high' : 'low'}
                      decoding="async"
                      alt={campaign.id === 'skin'
                        ? 'A natural-skin beauty portrait in warm diffused light, with the face unobscured and skin texture visible'
                        : 'A small amount of moisturiser gently applied to a cheek in warm daylight'}
                    />
                  </picture>
                )}
              </div>
              <div className="hero-copy">
                <p className="hero-eyebrow">{campaign.eyebrow}</p>
                <Heading className="hero-title">{campaign.id === 'skin' ? <>THE ART OF<br /> ELEVATED<br /> SKINCARE.</> : campaign.title}</Heading>
                <p className="hero-description">{campaign.description}</p>
                <div className="hero-cta-row">
                  <Link className="hero-cta" to={campaign.to} tabIndex={isCurrent ? 0 : -1}>
                    {campaign.cta}
                    <ArrowUpRight aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="hero-navigation">
        <div
          className="hero-campaign-tabs"
          role="tablist"
          aria-label="Choose a campaign"
          onKeyDown={navigateWithKeyboard}
        >
          {CAMPAIGNS.map((campaign, campaignIndex) => (
            <button
              key={campaign.id}
              id={`hero-campaign-tab-${campaignIndex}`}
              className="hero-campaign-tab"
              type="button"
              role="tab"
              aria-selected={campaignIndex === index}
              aria-controls={`hero-campaign-panel-${campaignIndex}`}
              tabIndex={campaignIndex === index ? 0 : -1}
              onClick={() => go(campaignIndex)}
            >
              <span>{campaign.nav}</span>
              <span className="hero-tab-line" aria-hidden="true">
                {campaignIndex === index && ready && !reducedMotion && phase === 'idle' && (
                  <span
                    key={`${campaignIndex}-${phase}`}
                    className="hero-tab-progress"
                    style={{ animationDuration: `${HOLD_MS}ms`, animationPlayState: autoplayActive ? 'running' : 'paused' }}
                  />
                )}
              </span>
            </button>
          ))}
        </div>
      </div>

      <p className="sr-only" aria-live={autoplayActive?'off':'polite'} aria-atomic="true">
        Campaign {index + 1} of {CAMPAIGNS.length}: {CAMPAIGNS[index].nav}
      </p>
    </section>
  )
}
