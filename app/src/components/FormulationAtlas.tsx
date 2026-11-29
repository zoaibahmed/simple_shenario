import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import { formulationIngredients as ingredients } from '@/data/formulation'
import { productIdsForIngredient } from '@/data/formulaSource'
import { ingredientAssociationsApproved, privateReview } from '@/data/homepage'
import { products } from '@/data/products'
import { useNearbyMedia } from '@/lib/useNearbyMedia'

export default function FormulationAtlas() {
  const [selected, setSelected] = useState(0)
  const [status, setStatus] = useState('')
  const id = useId(), request = useRef(0)
  const images = useRef<(HTMLImageElement | null)[]>([])
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const { ref, nearby } = useNearbyMedia()
  useEffect(() => () => { request.current++ }, [])

  function prepare(index: number) { if (images.current[index]) images.current[index]!.loading = 'eager' }
  async function choose(index: number) {
    const token = ++request.current
    prepare(index)
    setStatus('Preparing ingredient image…')
    try {
      await images.current[index]?.decode()
      if (token === request.current) { setSelected(index); setStatus('') }
    } catch {
      if (token === request.current) setStatus('This photograph is unavailable. Choose another ingredient or explore the chapters below.')
    }
  }
  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? ingredients.length - 1
      : ['ArrowRight', 'ArrowDown'].includes(event.key) ? (index + 1) % ingredients.length
      : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? (index + ingredients.length - 1) % ingredients.length : null
    if (next === null) return
    event.preventDefault(); void choose(next); tabs.current[next]?.focus({ preventScroll: true })
  }

  return <section ref={ref} className="formulation-atlas-section editorial-shell" aria-labelledby="formulation-atlas-title">
    <div className="formulation-atlas-heading"><div><p className="editorial-kicker">The ingredient atlas</p><h2 id="formulation-atlas-title">Ingredients,<br />in perspective.</h2></div><p>Explore the role of each ingredient.<br />A closer look, at your own pace.</p></div>
    <div className="formulation-atlas" data-ingredient={ingredients[selected].id} aria-busy={status === 'Preparing ingredient image…'}>
      <div className="formulation-atlas-media">
        {ingredients.map((item, index) => <img key={item.id} src={item.image} alt={index === selected ? item.alt : ''} aria-hidden={index !== selected} data-active={index === selected} ref={element => { images.current[index] = element }} loading={nearby && index === selected ? 'eager' : 'lazy'} decoding="async" width="1200" height="900" style={{ objectPosition: item.position }} />)}
        <span className="formulation-media-caption">{selected === 7 ? <a href="#/formulation#botanical-image-credit">Aloe flower / Photo credit ↗</a> : 'Illustrative skincare and cosmetic materials'}</span>
      </div>
      <div className="formulation-atlas-navigation">
        <div className="formulation-atlas-tabs" role="tablist" aria-label="Explore formulation ingredients" aria-orientation="vertical">
          {ingredients.map((item, index) => <button key={item.id} id={`${id}-tab-${index}`} role="tab" type="button" aria-selected={selected === index} aria-controls={`${id}-panel-${index}`} tabIndex={selected === index ? 0 : -1} onPointerEnter={() => prepare(index)} onFocus={() => prepare(index)} onClick={() => void choose(index)} onKeyDown={event => navigate(event, index)} ref={element => { tabs.current[index] = element }}><span>{item.name}<small>{item.role}</small></span><span aria-hidden="true">↗</span></button>)}
        </div>
        <div className="formulation-atlas-mobile"><label htmlFor={`${id}-select`}>Choose an ingredient</label><div><button type="button" aria-label="Previous ingredient" onClick={() => void choose((selected + ingredients.length - 1) % ingredients.length)}>←</button><select id={`${id}-select`} value={selected} aria-controls={`${id}-panel-${selected}`} onChange={event => void choose(Number(event.target.value))}>{ingredients.map((item, index) => <option value={index} key={item.id}>{item.name}</option>)}</select><button type="button" aria-label="Next ingredient" onClick={() => void choose((selected + 1) % ingredients.length)}>→</button></div></div>
        <p className="formulation-atlas-status" role="status">{status || `${String(selected + 1).padStart(2, '0')} / ${String(ingredients.length).padStart(2, '0')}`}</p>
      </div>
      <div className="formulation-atlas-panels">
        {ingredients.map((item, index) => {
          const found = products.filter(product => productIdsForIngredient(item.inci).includes(product.id as 'serum' | 'cream'))
          return <div key={item.id} className="formulation-atlas-panel" id={`${id}-panel-${index}`} role="tabpanel" aria-labelledby={`${id}-tab-${index}`} tabIndex={selected === index ? 0 : -1} aria-hidden={selected !== index} inert={selected !== index} data-active={selected === index}>
            <div><p className="editorial-kicker">{item.role}</p><h3>{item.name}</h3><p>{item.copy}</p></div>
            <div className="formulation-product-association"><span>{ingredientAssociationsApproved ? 'In the formulation' : privateReview ? 'Listed in the supplied PDF' : 'Explore the collection'}</span>{privateReview || ingredientAssociationsApproved ? found.map(product => <Link key={product.id} to={`/product/${product.slug}`}>{product.name}<span aria-hidden="true">↗</span></Link>) : <Link to="/shop">LUMICLEAR <span aria-hidden="true">↗</span></Link>}</div>
          </div>
        })}
      </div>
    </div>
    <p className="formulation-atlas-footnote">Ingredient education describes general cosmetic roles. It does not establish clinical results for the finished products.</p>
    {privateReview && <p className="editorial-review">Source associations: TIL.pdf, pages 12 and 15. Manufacturer confirmation and reconciliation with the existing product-page ingredient lists remain required.</p>}
  </section>
}
