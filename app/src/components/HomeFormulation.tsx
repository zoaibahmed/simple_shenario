import { Link } from 'react-router'
import IngredientFeature from './IngredientFeature'
import { featuredIngredients } from '@/data/formulation'
import '../pages/RoundTwo.css'

export default function HomeFormulation() {
  return (
    <section className="ingredient-editorial" aria-labelledby="home-formulation-title">
      <div className="roundtwo-shell">
        <IngredientFeature variant="home" ingredients={featuredIngredients} introduction={<>
          <p className="editorial-kicker">Our formulation philosophy</p>
          <h2 id="home-formulation-title">Thoughtful ingredients.</h2>
          <p>A closer look at four everyday skincare ingredients and the roles they play.</p>
        </>}>
          <Link className="editorial-link" to="/formulation">Explore our formulation</Link>
        </IngredientFeature>
      </div>
    </section>
  )
}
