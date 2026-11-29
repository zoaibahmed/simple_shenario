import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import { ingredientAssociationsApproved, ingredients, privateReview } from '@/data/homepage'
import { products } from '@/data/products'
import { useNearbyMedia } from '@/lib/useNearbyMedia'
import { productIdsForIngredient } from '@/data/formulaSource'

export default function HomeIngredients() {
  const [selected, setSelected] = useState(0)
  const id = useId()
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const images = useRef<(HTMLImageElement | null)[]>([])
  const request = useRef(0)
  const { ref, nearby } = useNearbyMedia()
  useEffect(() => () => { request.current++ }, [])

  async function choose(index: number) {
    const current = ++request.current
    const image = images.current[index]
    if (image) {
      image.loading = 'eager'
      await image.decode().catch(() => {})
    }
    if (current === request.current) setSelected(index)
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? ingredients.length - 1
      : ['ArrowRight', 'ArrowDown'].includes(event.key) ? (index + 1) % ingredients.length
      : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? (index + ingredients.length - 1) % ingredients.length : null
    if (next === null) return
    event.preventDefault()
    void choose(next)
    tabs.current[next]?.focus({ preventScroll: true })
  }

  return (
    <section ref={ref} className="home-ingredients home-shell" id="key-ingredients" aria-labelledby="home-ingredient-title">
      <div className="home-section-heading">
        <div><p className="home-kicker">The formulation atlas</p><h2 id="home-ingredient-title">Considered from<br />the first ingredient.</h2></div>
        <p>A closer look at the ingredients within the LUMICLEAR formulations.</p>
      </div>
      <div className="home-atlas" data-ingredient={selected}>
        <div className="home-atlas-menu">
          <div role="tablist" aria-label="Key skincare ingredients" aria-orientation="vertical">
            {ingredients.map((item, index) => (
              <button key={item.name} type="button" role="tab" id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`}
                aria-selected={selected === index} tabIndex={selected === index ? 0 : -1}
                onClick={() => void choose(index)} onKeyDown={event => navigate(event, index)}
                ref={element => { tabs.current[index] = element }}>
                <span>{item.name}<small>{item.family}</small></span><span aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
          <Link className="home-text-link" to="/formulation">Explore all ingredients <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="home-atlas-stage">
          <div className="home-atlas-images">
            {ingredients.map((item, index) => (
              <img decoding="async" key={item.name} src={item.image} alt={selected === index ? item.alt : ''} aria-hidden={selected !== index}
                data-active={selected === index} ref={element => { images.current[index] = element }}
                loading={nearby ? 'eager' : 'lazy'} width="1200" height="900" />
            ))}
            <span className="home-media-caption">Illustrative cosmetic materials</span>
          </div>
          <div className="home-atlas-panels">
            {ingredients.map((item, index) => {
              const found = products.filter(product => productIdsForIngredient(item.inci).includes(product.id as 'serum' | 'cream'))
              return (
                <div key={item.name} role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`}
                  aria-hidden={selected !== index} inert={selected !== index} data-active={selected === index}
                  tabIndex={selected === index ? 0 : -1} className="home-atlas-panel">
                  <div><p className="home-kicker">{item.family}</p><h3>{item.name}</h3><p>{item.copy}</p></div>
                  <div className="home-ingredient-products">
                    <span>{ingredientAssociationsApproved ? 'In the formulation' : privateReview ? 'Listed in the supplied PDF' : 'Explore the collection'}</span>
                    {(privateReview || ingredientAssociationsApproved) ? found.map(product => (
                      <Link to={`/product/${product.slug}`} key={product.id}>{product.name}<span aria-hidden="true">↗</span></Link>
                    )) : <Link to="/shop">LUMICLEAR <span aria-hidden="true">↗</span></Link>}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      {privateReview && <small className="home-preview-note">Ingredient associations follow TIL.pdf, pages 12 and 15. Manufacturer confirmation and reconciliation with the current product-page lists are required before launch.</small>}
    </section>
  )
}
