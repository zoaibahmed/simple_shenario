import { Link } from 'react-router'
import { formulationCopy } from '@/data/formulation'
import FormulationAtlas from '@/components/FormulationAtlas'
import './EditorialPages.css'
import './Formulation.css'

export default function Formulation() {
  return (
    <div className="formulation-page pt-[100px] md:pt-[116px]">
      <header className="formulation-intro">
        <p className="editorial-kicker">Formulation</p>
        <h1>Understanding the ingredients behind your ritual</h1>
        <p>{formulationCopy.introduction[0]} {formulationCopy.introduction[2]}</p>
      </header>

      <FormulationAtlas />

      <section className="formulation-closing" aria-labelledby="formulation-commitment">
        <h2 id="formulation-commitment">Our commitment</h2>
        <p>{formulationCopy.chapters[5].paragraphs[1]}</p>
        <Link to="/the-ritual" className="editorial-link">Explore the ritual</Link>
      </section>
    </div>
  )
}
