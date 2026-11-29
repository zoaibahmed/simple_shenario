import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import Reveal from '@/components/Reveal'
import { ingredientAssociationsApproved, ingredients, privateReview } from '@/data/homepage'
import { productIdsForIngredient } from '@/data/formulaSource'
import { products } from '@/data/products'

const INGREDIENT_WEBP: Record<string, string> = {
  '/assets/ing-niacinamide.jpg': '/assets/ing-niacinamide-640.webp',
  '/assets/ing-ferment.jpg': '/assets/ing-ferment-640.webp',
  '/assets/ing-tranexamic.jpg': '/assets/ing-tranexamic-640.webp',
  '/assets/ing-ceramide.jpg': '/assets/ing-ceramide-640.webp',
}

export default function HomeFormulation() {
  const [selected, setSelected] = useState(0)
  const id = useId()
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const ingredient = ingredients[selected]
  const associated = products.filter(product => productIdsForIngredient(ingredient.inci).includes(product.id as 'serum' | 'cream'))

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? ingredients.length - 1
      : ['ArrowRight', 'ArrowDown'].includes(event.key) ? (index + 1) % ingredients.length
      : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? (index + ingredients.length - 1) % ingredients.length : null
    if (next === null) return
    event.preventDefault()
    setSelected(next)
    tabs.current[next]?.focus({ preventScroll: true })
  }

  return (
    <section className="home-deferred-section mx-auto max-w-[1400px] px-6 py-20 md:px-10 md:py-28" aria-labelledby="home-formulation-title">
      <div className="grid items-center gap-12 md:grid-cols-12">
        <Reveal className="order-2 md:order-1 md:col-span-6">
          <div className="grid grid-cols-2 gap-4" role="tablist" aria-label="Explore key skincare ingredients">
            {ingredients.map((item, index) => (
              <button
                key={item.name}
                ref={element => { tabs.current[index] = element }}
                id={`${id}-tab-${index}`}
                type="button"
                role="tab"
                aria-selected={selected === index}
                aria-controls={`${id}-panel-${index}`}
                tabIndex={selected === index ? 0 : -1}
                onClick={() => setSelected(index)}
                onKeyDown={event => navigate(event, index)}
                className={`group relative overflow-hidden rounded-[18px] bg-[hsl(var(--blush-soft))] text-left outline-offset-4 transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[hsl(var(--ink))] ${selected === index ? 'opacity-100 ring-1 ring-[hsl(var(--ink))]/35' : 'opacity-75 hover:opacity-100'}`}
              >
                <picture>
                  {INGREDIENT_WEBP[item.image] && <source type="image/webp" srcSet={INGREDIENT_WEBP[item.image]} />}
                  <img
                    src={item.image}
                    alt=""
                    width="640"
                    height="640"
                    className="aspect-square w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025]"
                    loading="lazy"
                    decoding="async"
                  />
                </picture>
                <span className={`absolute inset-x-0 bottom-0 px-4 py-3 backdrop-blur-sm transition-colors duration-300 ${selected === index ? 'bg-white/95' : 'bg-white/85'}`}>
                  <span className="block text-[12px] tracking-wide text-[hsl(var(--ink))]">{item.name}</span>
                  <span className="mt-0.5 block text-[10px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">{item.family.toUpperCase()}</span>
                </span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-[10px] tracking-wide text-[hsl(var(--ink-soft))]">ILLUSTRATIVE COSMETIC MATERIALS AND SKINCARE TEXTURES</p>
        </Reveal>
        <Reveal className="order-1 md:order-2 md:col-span-5 md:col-start-8" delay={120}>
          <p className="text-[11px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">OUR FORMULATION PHILOSOPHY</p>
          <h2 id="home-formulation-title" className="section-title mt-5 text-balance">
            Thoughtful ingredients. Considered formulations.
          </h2>
          <p className="mt-5 text-[15px] leading-[1.7] text-[hsl(var(--ink-soft))]">
            Explore the cosmetic roles of hydration, moisture retention and skin conditioning through a concise
            selection of ingredients used in contemporary Korean skincare.
          </p>
          <div
            key={ingredient.name}
            id={`${id}-panel-${selected}`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${selected}`}
            className="ingredient-panel-fade mt-8 border-l border-[hsl(var(--border))] pl-5"
          >
            <p className="text-[10px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">
              {String(selected + 1).padStart(2, '0')} / {String(ingredients.length).padStart(2, '0')} — {ingredient.family.toUpperCase()}
            </p>
            <h3 className="mt-2 font-display text-[26px] font-light leading-[1.2] md:text-[28px]">{ingredient.name}</h3>
            <p className="mt-3 text-[14px] leading-[1.7] text-[hsl(var(--ink-soft))]">{ingredient.copy}</p>
            {(ingredientAssociationsApproved || privateReview) && (
              <div className="mt-5">
                <p className="text-[10px] tracking-luxe-sm text-[hsl(var(--ink-soft))]">{ingredientAssociationsApproved ? 'IN THE FORMULATION' : 'PRIVATE PDF ASSOCIATIONS - AWAITING APPROVAL'}</p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                  {associated.map(product => (
                    <Link key={product.id} to={`/product/${product.slug}`} className="text-[11px] underline underline-offset-4 transition-opacity duration-200 hover:opacity-55">
                      {product.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
          <Link
            to="/formulation"
            className="mt-8 inline-block text-[11px] tracking-luxe-sm underline underline-offset-8 transition-opacity duration-300 hover:opacity-50"
          >
            EXPLORE OUR FORMULATION
          </Link>
        </Reveal>
      </div>
    </section>
  )
}
