import { Link } from 'react-router'
import source from '@/data/brandChapters.json'
import { useEditorialContent, type EditorialContent, type EditorialImage } from '@/lib/editorialContent'
import { useEditorialMetadata } from '@/lib/useEditorialMetadata'
import './RoundTwo.css'
import './HouseChapters.css'

type Chapter = keyof typeof source

const houseLinks = [
  ['/our-story', 'Our Story'],
  ['/our-philosophy', 'Our Philosophy'],
  ['/our-future', 'Our Future'],
  ['/founders-letter', 'Our Founder'],
] as const

const founderSignOff = new Set(['With sincere gratitude,', 'The Founder', 'SHENERIO', 'Beyond Beauty. Beyond Expectations.'])
const principles = /^(CONSIDERATION|INNOVATION|RESPONSIBILITY)\b\s*(.*)$/

function ChapterImage({ image, priority = false }: { image: EditorialImage; priority?: boolean }) {
  return (
    <figure className="house-chapter-image">
      {image.src === '/assets/sensory-poster-desktop.webp' ? (
        <picture>
          <source media="(max-width: 480px)" srcSet="/assets/sensory-poster-mobile.webp" width="720" height="900" />
          <img src={image.src} alt={image.alt} width="1440" height="810" decoding="async" fetchPriority={priority ? 'high' : 'auto'} />
        </picture>
      ) : (
        <img src={image.src} alt={image.alt} width="1200" height="800" decoding="async" loading={priority ? 'eager' : undefined} fetchPriority={priority ? 'high' : 'auto'} />
      )}
      {image.caption && <figcaption>{image.caption}</figcaption>}
    </figure>
  )
}

type ChapterSection = EditorialContent['sections'][number]

function ChapterProse({ paragraphs, founder = false }: { paragraphs: string[]; founder?: boolean }) {
  return (
    <div className="chapter-prose">
      {paragraphs.map((paragraph, index) => {
        const principle = principles.exec(paragraph)
        if (principle) {
          return <div key={index} className="house-principle"><h3>{principle[1].toLowerCase()}</h3>{principle[2] && <p>{principle[2]}</p>}</div>
        }
        const subheading = founder && (
          paragraph.startsWith('And so began a journey') ? 'The years of development' :
          paragraph.startsWith('It taught me something I consider fundamental') ? 'Learning to listen' : ''
        )
        return subheading ? <div key={index} className="founder-paragraph"><h3>{subheading}</h3><p>{paragraph}</p></div> : <p key={index}>{paragraph}</p>
      })}
    </div>
  )
}

function FutureChapter({ content, image }: { content: EditorialContent; image?: EditorialImage }) {
  const entries = content.sections.map(section => ({ section, date: /^(203[05])\s*\/\s*(.+)$/.exec(section.heading) }))
  const opening = entries[0]?.date ? undefined : entries[0]?.section
  const milestones = entries.filter(entry => entry.date !== null)

  return (
    <>
      <header className="future-intro roundtwo-shell">
        <h1>{content.title}</h1>
        <p className="future-deck">{content.subtitle}</p>
        <div className="future-opening" data-has-image={Boolean(image)}>
          {opening && <div className="future-opening-copy"><ChapterProse paragraphs={opening.paragraphs} /></div>}
          {image && <ChapterImage image={image} />}
        </div>
      </header>
      {milestones.length > 0 && (
        <section className="future-milestones" aria-labelledby="future-milestones-title">
          <div className="roundtwo-shell">
            <div className="future-milestones-heading">
              <h2 id="future-milestones-title">What we hope to build</h2>
              <p className="chapter-aspiration">Both initiatives are long-term ambitions. SHENERIO does not currently operate the proposed helpline or research centre.</p>
            </div>
            <div className="future-milestone-grid">
              {milestones.map(({ section, date }) => date && (
                <section key={section.heading} className="house-milestone">
                  <h3><time className="house-milestone-year" dateTime={date[1]}>{date[1]}</time><span>{date[2]}</span></h3>
                  <ChapterProse paragraphs={section.paragraphs} />
                </section>
              ))}
            </div>
          </div>
        </section>
      )}
      <div className="house-chapter-content future-closing">
        {entries.filter(entry => !entry.date && entry.section !== opening).map(({ section }) => (
          <ChapterReading key={section.heading} section={section} />
        ))}
      </div>
    </>
  )
}

function ChapterReading({ section, founderOpening = false, isFounder = false, pageSubtitle }: {
  section: ChapterSection
  founderOpening?: boolean
  isFounder?: boolean
  pageSubtitle?: string
}) {
  const paragraphs = founderOpening ? section.paragraphs.slice(1) : section.paragraphs
  return (
    <section className="house-chapter-section">
      <div className="house-chapter-section-text">
        <h2>{founderOpening ? 'How SHENERIO began' : section.heading}</h2>
        {section.subheading && section.subheading !== pageSubtitle && !founderOpening && <p className="house-chapter-deck">{section.subheading}</p>}
        <ChapterProse paragraphs={paragraphs.filter(paragraph => !isFounder || !founderSignOff.has(paragraph.trim()))} founder={founderOpening} />
      </div>
    </section>
  )
}

export default function BrandChapter({ chapter }: { chapter: Chapter }) {
  const defaultContent = source[chapter]
  const { content, disabled } = useEditorialContent(chapter, defaultContent)
  const isFounder = chapter === 'founders-letter'
  const isFuture = chapter === 'our-future'
  const title = isFounder && content.title === source['founders-letter'].title ? 'Our Founder' : content.title
  useEditorialMetadata(title)

  if (disabled) {
    return <section className="brand-chapter chapter-unavailable"><h1>This chapter is being considered.</h1><Link to="/our-story">Discover the House</Link></section>
  }

  const hero = content.images.find(image => image.slot === 'hero')
  const detail = content.images.find(image => image.slot === 'detail')
  const chapterImage = hero ?? detail
  const opening = content.sections[0]?.paragraphs[0]
  return (
    <article className={`brand-chapter house-chapter brand-chapter--${chapter}`}>
      {isFuture ? <FutureChapter content={content} image={chapterImage} /> : (
        <>
          {isFounder ? (
            <header className="founder-feature roundtwo-shell" data-has-image={Boolean(chapterImage)}>
              <div className="founder-feature-copy">
                <div className="house-chapter-title">
                  <h1>{title}</h1>
                </div>
                {opening && <p className="founder-opening-copy">{opening}</p>}
              </div>
              {chapterImage && <ChapterImage image={chapterImage} priority />}
            </header>
          ) : (
            <header className="house-chapter-opening roundtwo-shell">
              <div className="house-chapter-title">
                <h1>{title}</h1>
                <p>{content.subtitle}</p>
              </div>
              {(hero || detail) && (
                <div className="house-chapter-places" data-paired={Boolean(hero && detail)}>
                  {hero && <ChapterImage image={hero} />}
                  {detail && <ChapterImage image={detail} />}
                </div>
              )}
            </header>
          )}
          <div className="house-chapter-content">
            {content.sections.map((section, index) => (
              <ChapterReading key={index} section={section} isFounder={isFounder} founderOpening={isFounder && index === 0} pageSubtitle={content.subtitle} />
            ))}
          </div>
        </>
      )}

      <nav className="house-chapter-nav roundtwo-shell" aria-label="Discover the House">
        <p>Explore the House</p>
        <ul>
          {houseLinks.map(([to, label]) => (
            <li key={to}>
              <Link to={to} aria-current={to === '/' + chapter ? 'page' : undefined}>{label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </article>
  )
}
