import { useEffect, useRef, useState } from 'react'
import { formulationIngredients } from '@/data/formulation'
import { sourceFormulas } from '@/data/formulaSource'
import { productDetails, type ProductId } from '@/data/productDetails'
import { ingredientAssociationsApproved, privateReview } from '@/data/homepage'
import { Link } from 'react-router'

const additional = [
  { id: 'propanediol', name: 'Propanediol', inci: 'Propanediol', role: 'Humectant', image: '/assets/ing-ferment.jpg', alt: 'Illustrative clear cosmetic liquid.', copy: 'A multifunctional cosmetic ingredient used as a humectant and solvent in skincare formulations.' },
  { id: 'butylene-glycol', name: 'Butylene Glycol', inci: 'Butylene Glycol', role: 'Moisture retention', image: '/assets/journal-serum-640.webp', alt: 'Illustrative transparent cosmetic droplets.', copy: 'A cosmetic ingredient that helps with moisture retention and formulation performance.' },
  { id: 'tocopherol', name: 'Tocopherol', inci: 'Tocopherol', role: 'Antioxidant care', image: '/assets/ing-ceramide.jpg', alt: 'Illustrative cosmetic cream texture.', copy: 'An antioxidant ingredient used in skincare formulations to help protect the formula’s oil components from oxidation and provide skin-conditioning benefits.' },
  { id: 'aloe', name: 'Aloe Barbadensis Flower Extract', inci: 'Aloe Barbadensis Flower Extract', role: 'Botanical extract', image: '/assets/formulation-aloe-flower-640.webp', alt: 'A genuine aloe flower, shown as illustrative ingredient context.', copy: 'A botanical ingredient used for its skin-conditioning properties.' },
  { id: 'ferment', name: 'Saccharomyces Ferment Filtrate', inci: 'Saccharomyces Ferment Filtrate', role: 'Ferment filtrate', image: '/assets/ing-ferment.jpg', alt: 'Illustrative transparent cosmetic liquid.', copy: 'A ferment-derived cosmetic ingredient used in skincare formulations.' },
  { id: 'centella', name: 'Centella Asiatica Extract', inci: 'Centella Asiatica Extract', role: 'Botanical conditioning', image: '/assets/ing-ceramide.jpg', alt: 'Illustrative moisturiser texture; not a botanical identification.', copy: 'A botanical ingredient valued in skincare for its conditioning properties.' },
]
const catalogue = [...formulationIngredients, ...additional]
export default function ProductIngredients({ productId }: { productId: ProductId }) {
  const ingredients = productDetails[productId].ingredients.map(id => catalogue.find(item => item.id === id)!).filter(item => sourceFormulas[productId].some(name => name.toLowerCase() === item.inci.toLowerCase()))
  const [index, setIndex] = useState(0), request = useRef(0), image = useRef<HTMLImageElement>(null)
  const ingredient = ingredients[index] ?? ingredients[0]
  useEffect(() => () => { request.current++ }, [])
  async function choose(next: number) {
    const token = ++request.current, asset = new Image()
    asset.src = ingredients[next].image
    await asset.decode().catch(() => { })
    if (request.current === token) setIndex(next)
  }
  if (!privateReview && !ingredientAssociationsApproved) return <div><p>Product-specific ingredient highlights await final manufacturer confirmation. Explore our ingredient education for the general roles of cosmetic ingredients.</p><Link className="editorial-link" to="/formulation">Explore Formulation <span aria-hidden="true">↗</span></Link></div>
  return <div className="pdp-ingredients"><p className="pdp-note">{ingredientAssociationsApproved ? 'In this formulation' : 'Private PDF mapping · manufacturer confirmation pending'}</p><div className="pdp-ingredient-scene" key={ingredient.id}><img ref={image} src={ingredient.image} alt={ingredient.alt} loading="lazy" decoding="async" width="640" height="640" /><div><p className="pdp-ingredient-number">{String(index + 1).padStart(2, '0')} / {String(ingredients.length).padStart(2, '0')}{ingredient.role ? ` · ${ingredient.role}` : ''}</p><h3>{ingredient.name}</h3><p>{ingredient.copy}</p></div></div><label className="pdp-ingredient-selector">Explore this formulation<select value={index} onChange={event => void choose(Number(event.target.value))}>{ingredients.map((item, i) => <option value={i} key={item.id}>{item.name}</option>)}</select></label><div className="pdp-ingredient-controls"><button type="button" aria-label="Previous key ingredient" onClick={() => void choose((index + ingredients.length - 1) % ingredients.length)}>←</button><span aria-live="polite">{ingredient.name}</span><button type="button" aria-label="Next key ingredient" onClick={() => void choose((index + 1) % ingredients.length)}>→</button></div></div>
}
