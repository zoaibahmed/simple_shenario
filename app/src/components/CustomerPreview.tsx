import { useState } from 'react'
import { Camera, Film, MessageSquare } from 'lucide-react'
const formats = [
 { title: 'Photography', icon: Camera, text: 'Original customer photographs with product context and permission to publish.' },
 { title: 'Customer film', icon: Film, text: 'Original application and routine videos, with permission from everyone featured.' },
 { title: 'Written experience', icon: MessageSquare, text: 'Genuine customer words with reviewed attribution and permission.' },
]
export default function CustomerPreview() {
 const [selected, setSelected] = useState(0)
 const item = formats[selected], Icon = item.icon
 return <section aria-labelledby="customer-preview-title" className="border-t border-[hsl(var(--border))]">
  <div className="mx-auto grid max-w-[1400px] gap-8 px-6 py-14 md:grid-cols-2 md:items-center md:gap-16 md:px-10">
   <div><p className="text-xs text-[hsl(var(--ink-soft))]">Private client preview</p><h2 id="customer-preview-title" className="section-title mt-4">Shared rituals.</h2><p className="mt-4 max-w-md text-sm leading-relaxed text-[hsl(var(--ink-soft))]">A considered space for customer photography, films and personal experiences. Genuine approved content is still required.</p>
    <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Preview customer content formats">{formats.map((format,i)=><button key={format.title} type="button" aria-pressed={selected===i} onClick={()=>setSelected(i)} className={`min-h-11 rounded-xl border border-[hsl(var(--border))] px-4 text-xs transition-colors ${selected===i?'bg-[hsl(var(--ink))] text-white':'bg-white'}`}>{format.title}</button>)}</div>
   </div>
   <div className="rounded-[22px] border border-[hsl(var(--border))] bg-[hsl(var(--blush-soft))]/40 p-7 md:p-10" aria-live="polite">{selected===0 ? <img src="/assets/newsletter-care-detail.webp" alt="Illustrative skincare photograph, not a SHENERIO customer" className="mb-5 aspect-[16/9] w-full rounded-xl object-cover" loading="lazy" /> : selected===1 ? <video src="/assets/detail-loop-mobile.mp4" poster="/assets/detail-poster-mobile.webp" controls playsInline preload="none" aria-label="Sample skincare film, not a customer testimonial" className="mb-5 aspect-[16/9] w-full rounded-xl object-cover" /> : <blockquote className="mb-5 font-display text-2xl">Sample editorial text: A quiet moment of care, morning and evening.</blockquote>}<Icon size={26} strokeWidth={1}/><h3 className="mt-5 font-display text-3xl">{item.title}</h3><p className="mt-3 max-w-md text-sm leading-relaxed text-[hsl(var(--ink-soft))]">{item.text}</p><p className="mt-6 border-t border-[hsl(var(--border))] pt-4 text-xs text-[hsl(var(--ink-soft))]">Sample material for layout review only. Not a customer, testimonial or product result.</p></div>
  </div>
 </section>
}
