import { featuredIngredients, formulationIngredients } from '@/data/formulation'
import { sourceFormulas } from '@/data/formulaSource'
import { productDetails, type ProductId } from '@/data/productDetails'
import { ingredientAssociationsApproved } from '@/data/homepage'
import IngredientFeature from './IngredientFeature'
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
  const verifiedIngredients = productDetails[productId].ingredients.flatMap(id => {
    const item = catalogue.find(candidate => candidate.id === id)
    return item && sourceFormulas[productId].some(name => name.toLowerCase() === item.inci.toLowerCase()) ? [item] : []
  })
  const showProductIngredients = ingredientAssociationsApproved && verifiedIngredients.length > 0
  return (
    <IngredientFeature
      variant="compact"
      ingredients={showProductIngredients ? verifiedIngredients : featuredIngredients}
      introduction={<p>{showProductIngredients
        ? 'Explore the role of each featured ingredient in this formulation.'
        : 'Explore four common skincare ingredients. Refer to the packaging for this product’s full ingredient list.'}</p>}
    >
      <Link className="editorial-link" to="/formulation">Explore the ingredient atlas</Link>
    </IngredientFeature>
  )
}
