import { Link } from 'react-router'
import { useAuth } from '@/context/AuthContext'
import '../pages/EditorialPages.css'
import '../pages/RoundTwo.css'
import './SkincareStories.css'

export default function SkincareInvitation({ standalone = false }: { standalone?: boolean }) {
  const { status } = useAuth()
  const Heading = standalone ? 'h1' : 'h2'

  return (
    <section className="stories-invitation roundtwo-shell" aria-labelledby="skincare-invitation-title">
      <div className="stories-invitation-copy">
        <p className="editorial-kicker">{standalone ? 'The SHENERIO community' : 'Skincare Stories'}</p>
        <Heading id="skincare-invitation-title">{standalone ? 'Skincare Stories.' : 'Every ritual has a story.'}</Heading>
        <p>{standalone
          ? 'The quiet moments, the rituals you return to and the reasons behind them. Share what skincare means to you in words, photographs or a short film.'
          : 'How do you make time for skincare? Share the everyday moments and routines that make your ritual yours.'}</p>
        <div className="stories-actions">
          <Link className="editorial-button" to="/account/share">{status === 'authenticated' ? 'Write your story' : 'Share your story'}</Link>
          {!standalone && <Link className="editorial-link" to="/skincare-stories">Explore Skincare Stories</Link>}
        </div>
        <small>We review submissions privately and publish with your permission.</small>
      </div>
      <figure>
        {standalone
          ? <img src="/assets/community-study-1200.webp" srcSet="/assets/community-study-640.webp 640w, /assets/community-study-1200.webp 1200w" sizes="(max-width: 767px) 92vw, 45vw" alt="A dropper held over a hand during a skincare routine." width="1200" height="800" decoding="async" />
          : <img src="/assets/ritual-opening-1400.webp" srcSet="/assets/ritual-opening-640.webp 640w, /assets/ritual-opening-1400.webp 1400w" sizes="(max-width: 767px) 92vw, 49vw" alt="A woman applying skincare in a quiet moment by the window." width="1400" height="933" loading="lazy" decoding="async" />}
        <figcaption>{standalone ? 'Serum application' : 'An everyday skincare ritual'} · Editorial photograph</figcaption>
      </figure>
    </section>
  )
}
