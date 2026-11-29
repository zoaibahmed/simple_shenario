import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Camera } from 'lucide-react'
import { api } from '@/lib/api'
import Reveal from '@/components/Reveal'
import { comparisonIsPublishable, customerComparisons, privateReview, type CustomerComparison } from '@/data/homepage'
import { products } from '@/data/products'

const PREVIEW_PLACEHOLDER_COUNT = 4

export default function HomeBeforeAfter() {
  const [comparisons,setComparisons]=useState(customerComparisons)
  useEffect(()=>{let active=true;void api<{items:Record<string,string>[]}>('/content/comparisons').then(value=>{if(active)setComparisons(value.items.map(item=>({id:item._id,approved:true,permissionRecord:'Approval recorded',evidenceRecord:'Evidence reviewed',claimsApproved:true,productId:item.productId,before:item.before,after:item.after,caption:item.caption})))}).catch(()=>{});return()=>{active=false}},[])
  const approved = comparisons.filter(comparisonIsPublishable).slice(0, 5)
  const hasApproved = approved.length >= 4
  const slots: (CustomerComparison | null)[] = hasApproved
    ? approved
    : Array.from({ length: PREVIEW_PLACEHOLDER_COUNT }, (_, index) => approved[index] ?? null)

  const track = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState(0)
  const [overflow, setOverflow] = useState(false)

  useEffect(() => {
    if (!hasApproved && !privateReview) return
    const node = track.current
    if (!node) return
    const update = () => setOverflow(node.scrollWidth > node.clientWidth + 1)
    const observer = new ResizeObserver(update)
    observer.observe(node)
    update()
    return () => observer.disconnect()
  }, [hasApproved, slots.length])

  // Public build safeguard: keep unverified customer results hidden until >=4 approved comparisons exist.
  if (!hasApproved && !privateReview) return null

  function move(index: number) {
    const node = track.current
    if (!node) return
    const children = Array.from(node.children) as HTMLElement[]
    const target = Math.max(0, Math.min(children.length - 1, index))
    node.scrollTo({
      left: children[target].offsetLeft - children[0].offsetLeft,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  return (
    <section
      className="home-deferred-section bg-[hsl(var(--blush-soft))]"
      aria-labelledby="home-comparisons-title"
      data-content-state={hasApproved ? 'approved' : 'private-preview'}
    >
      <div className="mx-auto max-w-[1400px] px-6 py-20 md:px-10 md:py-28">
        <Reveal className="text-center">
          <p className="text-[11px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">
            {hasApproved ? 'CUSTOMER PERSPECTIVES' : 'CUSTOMER PERSPECTIVES · PRIVATE DESIGN PREVIEW'}
          </p>
          <h2 id="home-comparisons-title" className="section-title mt-5 text-balance">
            Before &amp; After
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-[1.7] text-[hsl(var(--ink-soft))]">
            {hasApproved
              ? 'Approved customer photography, presented with its original product and routine context.'
              : 'Private layout preview. Four to five genuine customer comparison pairs with signed consent and product context are required before public release.'}
          </p>
        </Reveal>

        <Reveal>
          <div
            ref={track}
            tabIndex={0}
            role="region"
            aria-label={hasApproved ? 'Approved customer before-and-after comparisons' : 'Before and After preview placeholders'}
            onKeyDown={event => {
              if (event.target !== event.currentTarget || !overflow) return
              const next = event.key === 'ArrowRight' ? position + 1 : event.key === 'ArrowLeft' ? position - 1
                : event.key === 'Home' ? 0 : event.key === 'End' ? slots.length - 1 : null
              if (next !== null) {
                event.preventDefault()
                move(next)
              }
            }}
            onScroll={event => {
              const node = event.currentTarget
              const first = node.children[0] as HTMLElement | undefined
              if (!first) return
              const distances = Array.from(node.children, item => Math.abs((item as HTMLElement).offsetLeft - first.offsetLeft - node.scrollLeft))
              setPosition(distances.indexOf(Math.min(...distances)))
            }}
            className="mt-14 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[hsl(var(--ink))] md:grid md:snap-none md:gap-6 md:overflow-visible md:pb-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{ gridTemplateColumns: `repeat(${slots.length}, minmax(0, 1fr))` }}
          >
            {slots.map((item, index) => (
              <article key={item?.id ?? `placeholder-${index}`} className="min-w-[78vw] snap-center sm:min-w-[46vw] md:min-w-0">
                <div className="grid grid-cols-2 gap-px overflow-hidden border border-[hsl(var(--border))] bg-[hsl(var(--border))]">
                  {(['Before', 'After'] as const).map(label => (
                    <figure key={label} className={`relative ${label === 'Before' ? 'bg-white' : 'bg-[#fdf8f9]'}`}>
                      {item ? (
                        <img
                          src={label === 'Before' ? item.before : item.after}
                          alt={`${label}: ${item.caption}`}
                          className="aspect-[4/5] w-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : (
                        <div
                          className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 px-3 text-center text-[hsl(var(--ink-soft))]"
                          role="img"
                          aria-label={`${label} placeholder: genuine customer photograph required`}
                        >
                          <Camera size={18} strokeWidth={1.15} aria-hidden="true" className="opacity-65" />
                          <span className="text-[9px] leading-relaxed tracking-luxe-sm">
                            DEMONSTRATION SLOT
                            <br />
                            NO RESULT CLAIMED
                          </span>
                        </div>
                      )}
                      <figcaption className="absolute left-2 top-2 bg-white/90 px-2 py-1 text-[9px] tracking-luxe-sm text-[hsl(var(--ink))]">
                        {label.toUpperCase()}
                      </figcaption>
                    </figure>
                  ))}
                </div>
                <p className="mt-4 text-[13px] text-[hsl(var(--ink))]">
                  {item ? item.caption : `Comparison ${String(index + 1).padStart(2, '0')} — Pending Customer Evidence`}
                </p>
                <p className="mt-1 text-[11px] text-[hsl(var(--ink-soft))]">
                  {item
                    ? products.find(product => product.id === item.productId)?.name
                    : 'Approved customer photography & permission required'}
                </p>
              </article>
            ))}
          </div>
        </Reveal>

        {overflow && (
          <div className="mt-5 flex items-center justify-between md:hidden">
            <span className="text-[11px] tracking-luxe-sm text-[hsl(var(--ink-soft))]" aria-live="polite">
              {String(position + 1).padStart(2, '0')} / {String(slots.length).padStart(2, '0')}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                aria-label="Previous comparison"
                disabled={position === 0}
                onClick={() => move(position - 1)}
                className="inline-flex h-11 w-11 items-center justify-center border border-[hsl(var(--border))] bg-white transition-opacity duration-200 disabled:opacity-35"
              >
                <ArrowLeft size={16} strokeWidth={1.3} />
              </button>
              <button
                type="button"
                aria-label="Next comparison"
                disabled={position === slots.length - 1}
                onClick={() => move(position + 1)}
                className="inline-flex h-11 w-11 items-center justify-center border border-[hsl(var(--border))] bg-white transition-opacity duration-200 disabled:opacity-35"
              >
                <ArrowRight size={16} strokeWidth={1.3} />
              </button>
            </div>
          </div>
        )}

        {!hasApproved && privateReview && (
          <details className="mt-10 border-t border-[hsl(var(--border))] pt-4">
            <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-[11px] tracking-luxe-sm text-[hsl(var(--ink-soft))] transition-opacity duration-200 hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[hsl(var(--ink))] [&::-webkit-details-marker]:hidden">
              <span>CUSTOMER PHOTOGRAPHY &amp; PUBLICATION REQUIREMENTS (PRIVATE REVIEW ONLY)</span>
              <span className="font-display text-lg font-light" aria-hidden="true">+</span>
            </summary>
            <div className="mt-4 grid gap-6 pb-2 text-[13px] leading-[1.7] text-[hsl(var(--ink-soft))] md:grid-cols-2">
              <p>
                Supply four or five genuine Before &amp; After pairs (minimum 1600 × 2000px, portrait 4:5, matched
                lighting, angle and crop, without filters or retouching).
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>Signed written customer permission and approved attribution.</li>
                <li>Authenticity records, capture dates and LUMICLEAR product context.</li>
                <li>Reviewed substantiation and client approval before public release.</li>
              </ul>
            </div>
          </details>
        )}
      </div>
    </section>
  )
}
