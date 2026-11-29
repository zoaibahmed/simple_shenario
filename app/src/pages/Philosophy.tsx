import { Link } from 'react-router'
import Reveal from '@/components/Reveal'

const PILLARS = [
  {
    n: '01',
    title: 'Thoughtful formulation',
    text: 'We value considered ingredient selection and the role each ingredient plays in the overall skincare experience.',
  },
  {
    n: '02',
    title: 'Inspired by Korean innovation',
    text: 'Our products are formulated and manufactured in South Korea — a country recognised for its contribution to modern skincare.',
  },
  {
    n: '03',
    title: 'Refined simplicity',
    text: 'We believe skincare should be uncomplicated, purposeful and enjoyable. Every product should have a meaningful place in your daily ritual.',
  },
  {
    n: '04',
    title: 'The beauty of everyday rituals',
    text: 'Caring for your skin should be an experience to look forward to — a moment to pause, reconnect and invest in yourself.',
  },
]

export default function Philosophy() {
  return (
    <div className="pt-[100px] md:pt-[116px]">
      <header className="bg-[hsl(var(--blush-soft))]">
        <div className="mx-auto max-w-[900px] px-6 py-16 text-center md:py-24">
          <p className="text-[11px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">OUR PHILOSOPHY</p>
          <h1 className="mt-5 font-display text-[44px] font-light leading-[1.12] md:text-[56px] text-balance">
            A contemporary vision of luxury skincare
          </h1>
        </div>
      </header>

      <section className="mx-auto max-w-[820px] px-6 py-16 md:py-24">
        <Reveal>
          <h2 className="font-display text-3xl font-light md:text-4xl">Our story</h2>
          <div className="mt-7 space-y-5 text-[15px] leading-[1.75] text-[hsl(var(--ink-soft))]">
            <p>
              SHENERIO was founded in London with a vision to create a distinctive expression of modern luxury
              skincare. Inspired by the evolving world of beauty and the innovation of South Korean skincare
              formulation, we believe in bringing together thoughtful ingredients, considered formulations and an
              elevated approach to everyday care.
            </p>
            <p>
              Our products are formulated and manufactured in South Korea, reflecting our appreciation for the
              country&apos;s contribution to modern skincare development.
            </p>
            <p>
              Our journey begins with the Lumiclear collection — two skincare essentials that represent our
              approach to modern skincare, designed for women and men.
            </p>
            <p>
              As our house evolves, we remain committed to building a considered portfolio of products that
              reflects our vision. We invite you to discover a different perspective on skincare.
            </p>
          </div>
          <p className="mt-10 font-display text-2xl font-light">SHENERIO. A modern expression of elevated care.</p>
        </Reveal>
      </section>

      {/* Korean heritage — client review §11 */}
      <section aria-label="Our Korean heritage">
        <Reveal>
          <div className="relative overflow-hidden">
            <picture>
              <source
                type="image/webp"
                srcSet="/assets/korean-heritage-960.webp 960w, /assets/korean-heritage-1600.webp 1600w"
                sizes="100vw"
              />
              <img
                src="/assets/korean-heritage.jpg"
                alt="A traditional Korean hanok courtyard at dusk, lantern light glowing from paper windows"
                width="2048"
                height="1152"
                className="h-[56svh] min-h-[360px] w-full object-cover md:h-[72svh]"
                loading="lazy"
                decoding="async"
              />
            </picture>
            <div className="absolute inset-0 bg-gradient-to-t from-[hsl(var(--ink))]/65 via-[hsl(var(--ink))]/25 to-transparent" />
            <div className="absolute inset-0 flex items-end">
              <div className="mx-auto w-full max-w-[1400px] px-6 pb-12 md:px-10 md:pb-16">
                <p className="text-[11px] tracking-luxe text-white/90">OUR KOREAN HERITAGE</p>
                <h2 className="mt-4 max-w-xl font-display text-3xl font-light leading-[1.15] text-white md:text-[44px]">
                  Korean formulation, considered in London
                </h2>
                <p className="mt-4 max-w-lg text-[15px] leading-[1.7] text-white/90">
                  Our appreciation for South Korean skincare formulation and considered everyday rituals informs
                  the SHENERIO approach — bringing thoughtful ingredient selection into a contemporary London context.
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="border-t border-[hsl(var(--border))]">
        <div className="mx-auto max-w-[1400px] px-6 py-16 md:px-10 md:py-24">
          <Reveal>
            <h2 className="font-display text-3xl font-light md:text-4xl">Our philosophy</h2>
          </Reveal>
          <div className="mt-10 grid gap-x-12 gap-y-12 md:grid-cols-2">
            {PILLARS.map((p, i) => (
              <Reveal key={p.n} delay={i * 100}>
                <div className="border-t border-[hsl(var(--ink))] pt-6">
                  <span className="text-[11px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">{p.n}</span>
                  <h3 className="mt-3 font-display text-2xl font-light">{p.title}</h3>
                  <p className="mt-3 max-w-md text-[15px] leading-[1.7] text-[hsl(var(--ink-soft))]">{p.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-14 flex flex-wrap gap-8 border-t border-[hsl(var(--border))] pt-10">
            <Link to="/shop" className="text-[11px] tracking-luxe-sm underline underline-offset-8 transition-opacity duration-300 hover:opacity-50">
              DISCOVER THE COLLECTION
            </Link>
            <Link to="/formulation" className="text-[11px] tracking-luxe-sm underline underline-offset-8 transition-opacity duration-300 hover:opacity-50">
              EXPLORE OUR FORMULATION
            </Link>
          </Reveal>
        </div>
      </section>
    </div>
  )
}
