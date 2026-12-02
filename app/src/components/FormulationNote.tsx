import { Link } from 'react-router'
import { useEditorialContent } from '@/lib/editorialContent'
import { editorialDefaults } from '@/data/editorialDefaults'
import '../pages/RoundTwo.css'
import './FormulationNote.css'

export default function FormulationNote() {
  const { content, disabled } = useEditorialContent('formulation-note', editorialDefaults['formulation-note'])
  if (disabled) return null
  const photographs = content.images.slice(0, 3)

  return (
    <section className="formulation-note" aria-labelledby="formulation-note-title">
      <div className="formulation-note-layout roundtwo-shell">
        <div className="formulation-note-copy">
          <p className="editorial-kicker">Inside the House</p>
          <h2 id="formulation-note-title">{content.title}</h2>
          {content.subtitle && <p className="formulation-note-intro">{content.subtitle}</p>}
          <p>{content.intro}</p>
          {content.sections.map((section, index) => (
            <div className="formulation-note-section" key={index}>
              {section.heading && <h3>{section.heading}</h3>}
              {section.subheading && <p>{section.subheading}</p>}
              {section.paragraphs.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
            </div>
          ))}
          <Link className="editorial-link" to="/formulation">Explore our formulations</Link>
        </div>
        {photographs.length > 0 && (
          <div className="formulation-note-images">
            {photographs.map(image => (
              <figure key={image.slot}>
                <img src={image.src} alt={image.alt} loading="lazy" decoding="async" width={960} height={640} />
                {image.caption && <figcaption>{image.caption}</figcaption>}
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
