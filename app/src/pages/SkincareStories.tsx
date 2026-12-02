import { Link } from 'react-router'
import HomeCustomerExperiences from '@/components/HomeCustomerExperiences'
import { useEditorialMetadata } from '@/lib/useEditorialMetadata'

export default function SkincareStories() {
  useEditorialMetadata('Skincare Stories')
  return (
    <div className="skincare-stories-page">
      <HomeCustomerExperiences standalone />
      <section className="stories-permission roundtwo-shell" aria-labelledby="stories-permission-title">
        <h2 id="stories-permission-title">Your words. Your permission.</h2>
        <p>You choose what to share. If a contribution is published, you can withdraw your permission through your account.</p>
        <Link to="/account/share" className="editorial-link">Manage your contributions</Link>
      </section>
    </div>
  )
}
