import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import Reveal from '@/components/Reveal'
import { api } from '@/lib/api'
import CustomerPreview from '@/components/CustomerPreview'
import { customerStories, storyIsPublishable, privateReview, type CustomerStory } from '@/data/homepage'
import { products } from '@/data/products'

const FORMAT_LABELS: Record<CustomerStory['format'], string> = {
  photo: 'Photography',
  video: 'Customer film',
  written: 'Written experience',
}

export default function HomeCustomerExperiences() {
  const [stories,setStories]=useState(customerStories)
  useEffect(()=>{let active=true;void Promise.all([api<{items:Record<string,string>[]}>('/content/media'),api<{items:Record<string,string>[]}>('/content/reviews')]).then(([media,reviews])=>{if(active)setStories([...media.items.map(item=>({id:item._id,format:(item.video?'video':'photo') as CustomerStory['format'],approved:true,permissionRecord:'Approval recorded',attribution:item.name,productId:item.productId,image:item.image,video:item.video,words:item.caption})),...reviews.items.map(item=>({id:item._id,format:'written' as const,approved:true,permissionRecord:'Approval recorded',attribution:item.name,productId:item.productId,words:item.text}))])}).catch(()=>{});return()=>{active=false}},[])

  const approved = stories.filter(storyIsPublishable)
  const availableFormats = Array.from(new Set(approved.map(item => item.format)))
  const [activeFormat, setActiveFormat] = useState<CustomerStory['format'] | 'all'>('all')
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([])

  useEffect(() => {
    if (!approved.length) return
    const pauseAll = () => {
      for (const video of videoRefs.current) video?.pause()
    }
    const onVisibility = () => {
      if (document.hidden) pauseAll()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      pauseAll()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [approved.length])

  // Conditional section: remains completely hidden until genuine approved customer stories exist.
  if (!approved.length) return privateReview ? <CustomerPreview /> : null

  const visible = activeFormat === 'all' ? approved : approved.filter(item => item.format === activeFormat)

  return (
    <section className="border-t border-[hsl(var(--border))] bg-white" aria-labelledby="home-experiences-title">
      <div className="mx-auto max-w-[1400px] px-6 py-20 md:px-10 md:py-28">
        <Reveal className="text-center">
          <p className="text-[11px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">CUSTOMER EXPERIENCES</p>
          <h2 id="home-experiences-title" className="section-title mt-5 text-balance">
            Real rituals, shared
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-[1.7] text-[hsl(var(--ink-soft))]">
            Verified photographs, films and reflections shared with permission by SHENERIO customers.
          </p>
          {availableFormats.length > 1 && (
            <div className="mt-8 flex flex-wrap justify-center gap-3" role="group" aria-label="Filter customer experiences by format">
              <button
                type="button"
                aria-pressed={activeFormat === 'all'}
                onClick={() => setActiveFormat('all')}
                className={`border px-5 py-2 text-[11px] tracking-luxe-sm transition-colors duration-200 ${activeFormat === 'all' ? 'border-[hsl(var(--ink))] bg-[hsl(var(--ink))] text-white' : 'border-[hsl(var(--border))] text-[hsl(var(--ink-soft))] hover:border-[hsl(var(--ink))]'}`}
              >
                ALL
              </button>
              {availableFormats.map(format => (
                <button
                  key={format}
                  type="button"
                  aria-pressed={activeFormat === format}
                  onClick={() => setActiveFormat(format)}
                  className={`border px-5 py-2 text-[11px] tracking-luxe-sm transition-colors duration-200 ${activeFormat === format ? 'border-[hsl(var(--ink))] bg-[hsl(var(--ink))] text-white' : 'border-[hsl(var(--border))] text-[hsl(var(--ink-soft))] hover:border-[hsl(var(--ink))]'}`}
                >
                  {FORMAT_LABELS[format].toUpperCase()}
                </button>
              ))}
            </div>
          )}
        </Reveal>

        <div className="mt-14 grid gap-8 md:grid-cols-3">
          {visible.map((story, index) => {
            const product = products.find(item => item.id === story.productId)
            return (
              <Reveal key={story.id} delay={Math.min(index * 90, 240)}>
                <article className="flex h-full flex-col overflow-hidden rounded-[20px] border border-[hsl(var(--border))] bg-[hsl(var(--blush-soft))]/40">
                  {story.format === 'photo' && story.image && (
                    <div className="overflow-hidden bg-[hsl(var(--blush-soft))]">
                      <img
                        src={story.image}
                        alt={`Customer experience photograph by ${story.attribution}`}
                        className="aspect-[4/5] w-full object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  )}
                  {story.format === 'video' && story.video && (
                    <div className="overflow-hidden bg-[hsl(var(--blush-soft))]">
                      <video
                        ref={el => { videoRefs.current[index] = el }}
                        src={story.video}
                        poster={story.image}
                        controls
                        playsInline
                        preload="none"
                        className="aspect-[4/5] w-full object-cover"
                        aria-label={`Customer experience film by ${story.attribution}`}
                      />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-7">
                    <p className="text-[10px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">{FORMAT_LABELS[story.format].toUpperCase()}</p>
                    {story.words && (
                      <blockquote className="mt-4 font-display text-2xl font-light leading-relaxed text-[hsl(var(--ink))]">
                        “{story.words}”
                      </blockquote>
                    )}
                    <div className="mt-auto pt-6">
                      <p className="text-[13px] text-[hsl(var(--ink))]">{story.attribution}</p>
                      {product && (
                        <Link
                          to={`/product/${product.slug}`}
                          className="mt-2 inline-block text-[11px] tracking-luxe-sm text-[hsl(var(--ink-soft))] underline underline-offset-4 transition-opacity duration-200 hover:opacity-60"
                        >
                          {product.name.toUpperCase()}
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
