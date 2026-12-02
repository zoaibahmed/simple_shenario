import { formulationIngredients } from '@/data/formulation'
import IngredientFeature from './IngredientFeature'

export default function FormulationAtlas() {
  return (
    <section className="formulation-atlas-section roundtwo-shell" aria-labelledby="formulation-atlas-title">
      <IngredientFeature variant="atlas" ingredients={formulationIngredients} introduction={<>
        <p className="editorial-kicker">The ingredient atlas</p>
        <h2 id="formulation-atlas-title">What each ingredient does.</h2>
        <p>Explore the roles ingredients play in hydration, moisturisation and skin conditioning.</p>
      </>} />
    </section>
  )
}
