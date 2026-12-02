import { Link } from 'react-router'
import Reveal from '@/components/Reveal'

const ARTICLES = [
  'The Science of Niacinamide: Understanding Vitamin B3 in Skincare',
  'Hydration Explained: The Role of Glycerin and Hyaluronic Acid',
  'The Art of Moisturising: Understanding Moisturising Ingredients',
]

export default function Journal() {
  return (
    <div className="pt-[100px] md:pt-[116px]">
      <header className="mx-auto max-w-[900px] px-6 py-16 text-center md:py-24">
        <p className="text-[11px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">THE SHENERIO JOURNAL</p>
        <h1 className="mt-5 font-display text-[44px] font-light leading-[1.12] md:text-[56px] text-balance">
          A considered perspective on skincare
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-[15px] leading-[1.7] text-[hsl(var(--ink-soft))]">
          Skincare knowledge, ingredient education and contemporary perspectives on modern beauty.
        </p>
      </header>

      <section className="mx-auto max-w-[1400px] px-6 pb-20 md:px-10 md:pb-28">
        <Reveal>
          <article className="grid gap-0 border border-[hsl(var(--border))] md:grid-cols-2">
            <img
              src="/assets/ing-niacinamide.jpg"
              alt="Illustrative white cosmetic powder in a ceramic dish"
              width="1024"
              height="1024"
              className="aspect-[4/3] w-full object-cover md:aspect-auto md:h-full"
              loading="lazy"
              decoding="async"
            />
            <div className="flex flex-col justify-center p-8 md:p-14">
              <p className="text-[11px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">FEATURED PERSPECTIVE</p>
              <h2 className="mt-4 font-display text-3xl font-light leading-snug md:text-4xl">
                Niacinamide: an essential ingredient in modern skincare
              </h2>
              <p className="mt-5 text-[15px] leading-[1.7] text-[hsl(var(--ink-soft))]">
                Niacinamide, also known as vitamin B3, is one of the most widely recognised ingredients in
                contemporary skincare. Explore its cosmetic role and our considered approach to formulation education.
              </p>
              <div className="mt-8 flex flex-wrap gap-6">
                <Link
                  to="/formulation"
                  className="inline-block self-start text-[11px] tracking-luxe-sm underline underline-offset-8 transition-opacity duration-300 hover:opacity-50"
                >
                  EXPLORE OUR FORMULATION
                </Link>
                <Link
                  to="/the-ritual"
                  className="inline-block self-start text-[11px] tracking-luxe-sm text-[hsl(var(--ink-soft))] underline underline-offset-8 transition-opacity duration-300 hover:opacity-50"
                >
                  DISCOVER THE RITUAL
                </Link>
              </div>
            </div>
          </article>
        </Reveal>

        <div className="mt-16">
          <p className="text-[11px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">FORTHCOMING IN THE JOURNAL</p>
          <div className="mt-6 grid gap-x-12 gap-y-6 md:grid-cols-3">
            {ARTICLES.map((title, i) => (
              <Reveal key={title} delay={(i % 3) * 100}>
                <div className="border-t border-[hsl(var(--border))] py-5">
                  <span className="text-[11px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-3 font-display text-[22px] font-light leading-snug">{title}</h3>
                  <p className="mt-3 text-[13px] text-[hsl(var(--ink-soft))]">In preparation — coming soon to the Journal.</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
