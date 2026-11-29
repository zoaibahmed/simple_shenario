import { Link } from 'react-router'
import Reveal from '@/components/Reveal'
import { formulationCopy, formulationIngredients } from '@/data/formulation'

const chapters = formulationCopy.chapters
const SECTIONS = [
  {
    title: chapters[3].title,
    text: chapters[3].paragraphs.join(' '),
  },
  {
    title: chapters[0].title,
    text: chapters[0].paragraphs.join(' '),
  },
  {
    title: 'Skin conditioning & nourishment',
    text: [...chapters[1].paragraphs, ...chapters[2].paragraphs].join(' '),
  },
  {
    title: chapters[4].title,
    text: chapters[4].paragraphs.join(' '),
  },
]

const INGREDIENTS = [
  formulationIngredients[0],
  formulationIngredients[1],
  formulationIngredients[7],
]

export default function Formulation() {
  return (
    <div className="pt-[100px] md:pt-[116px]">
      <header className="border-b border-[hsl(var(--border))]">
        <div className="mx-auto max-w-[900px] px-6 py-16 text-center md:py-24">
          <p className="text-[11px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">FORMULATION</p>
          <h1 className="mt-5 font-display text-[44px] font-light leading-[1.12] md:text-[56px] text-balance">
            Understanding the ingredients behind your ritual
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-[15px] leading-[1.7] text-[hsl(var(--ink-soft))]">
            {formulationCopy.introduction.join(' ')}
          </p>
        </div>
      </header>

      <section className="mx-auto max-w-[1400px] px-6 py-16 md:px-10 md:py-24">
        <div className="grid gap-8 md:grid-cols-3">
          {INGREDIENTS.map((ingredient, i) => (
            <Reveal key={ingredient.id} delay={i * 120}>
              <div className="overflow-hidden bg-[hsl(var(--blush-soft))]">
                <img
                  src={ingredient.image}
                  alt={ingredient.alt}
                  width="1024"
                  height="1024"
                  className="aspect-square w-full object-cover transition-transform duration-700 ease-out hover:scale-[1.025]"
                  style={{ objectPosition: ingredient.position }}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <p className="mt-5 text-center text-[10px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">{ingredient.role.toUpperCase()}</p>
              <p className="mt-1.5 text-center font-display text-2xl font-light">{ingredient.name}</p>
              <p className="mx-auto mt-2.5 max-w-sm text-center text-[13px] leading-[1.7] text-[hsl(var(--ink-soft))]">{ingredient.copy}</p>
            </Reveal>
          ))}
        </div>
        <p className="mt-8 text-center text-[10px] tracking-wide text-[hsl(var(--ink-soft))]">
          ILLUSTRATIVE COSMETIC MATERIALS AND BOTANICAL CONTEXT — FORMULATED AND MANUFACTURED IN SOUTH KOREA
        </p>
      </section>

      <section className="mx-auto max-w-[900px] px-6 pb-20 md:pb-28">
        <div className="divide-y divide-[hsl(var(--border))] border-t border-[hsl(var(--border))]">
          {SECTIONS.map((section, i) => (
            <Reveal key={section.title} delay={i * 60}>
              <div className="grid gap-4 py-8 md:grid-cols-12 md:items-baseline">
                <h2 className="font-display text-[26px] font-light leading-[1.2] md:col-span-4">{section.title}</h2>
                <p className="text-[15px] leading-[1.75] text-[hsl(var(--ink-soft))] md:col-span-8">{section.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-12 bg-[hsl(var(--blush-soft))] p-8 text-center md:p-12">
          <p className="text-[11px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">OUR COMMITMENT</p>
          <p className="mx-auto mt-4 max-w-xl font-display text-2xl font-light leading-relaxed md:text-[28px]">
            Thoughtful ingredients. Responsible communication. A considered approach to everyday skincare.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-6">
            <Link to="/shop" className="text-[11px] tracking-luxe-sm underline underline-offset-8 transition-opacity duration-300 hover:opacity-50">
              DISCOVER THE COLLECTION
            </Link>
            <Link to="/the-ritual" className="text-[11px] tracking-luxe-sm underline underline-offset-8 transition-opacity duration-300 hover:opacity-50">
              EXPLORE THE RITUAL
            </Link>
          </div>
        </Reveal>
      </section>
    </div>
  )
}
