import Reveal from '@/components/Reveal'
import { careInformation, faqGroups } from '@/data/customerCare'

const FAQS = faqGroups.flatMap(group => group.items)

export default function Faq() {
  return (
    <div className="pt-[100px] md:pt-[116px]">
      <header className="mx-auto max-w-[900px] px-6 py-16 text-center md:py-24">
        <p className="text-[11px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">CUSTOMER CARE</p>
        <h1 className="mt-5 font-display text-[44px] font-light leading-[1.12] md:text-[56px]">Frequently asked questions</h1>
      </header>

      <section className="mx-auto max-w-[860px] px-6 pb-20 md:pb-28">
        <div className="divide-y divide-[hsl(var(--border))] border-y border-[hsl(var(--border))]">
          {FAQS.map((faq, i) => (
            <Reveal key={faq.id} delay={Math.min(i * 40, 200)}>
              <details className="store-faq-disclosure group py-5" id={faq.id}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-display text-[22px] font-light leading-[1.35] transition-opacity duration-200 hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[hsl(var(--ink))] [&::-webkit-details-marker]:hidden">
                  {faq.q}
                  <span className="shrink-0 font-display text-2xl font-light transition-transform duration-300 group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="mt-4 max-w-2xl text-[15px] leading-[1.7] text-[hsl(var(--ink-soft))]">{faq.a}</p>
              </details>
            </Reveal>
          ))}
        </div>

        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {['shipping', 'returns', 'privacy'].map(id => (
            <div key={id} id={id} className="scroll-mt-28 border border-[hsl(var(--border))] p-7 md:p-8">
              <h2 className="text-[11px] tracking-luxe-sm">{careInformation[id].title.toUpperCase()}</h2>
              {careInformation[id].copy.map(paragraph => (
                <p key={paragraph} className="mt-4 text-sm leading-[1.7] text-[hsl(var(--ink-soft))]">{paragraph}</p>
              ))}
            </div>
          ))}
        </div>
        <div id="terms" className="mt-10 scroll-mt-28 border-t border-[hsl(var(--border))] pt-8">
          <h2 className="text-[11px] tracking-luxe-sm">{careInformation.terms.title.toUpperCase()}</h2>
          <p className="mt-4 text-xs leading-[1.7] text-[hsl(var(--ink-soft))]">{careInformation.terms.copy.join(' ')}</p>
        </div>
      </section>
    </div>
  )
}
