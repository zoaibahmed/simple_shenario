import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { api } from '@/lib/api'
import { storyIsPublishable, type CustomerStory } from '@/data/homepage'
import { products } from '@/data/products'
import SkincareInvitation from './SkincareInvitation'
import './SkincareStories.css'

const formatLabels: Record<CustomerStory['format'], string> = {
  photo: 'Photo story',
  video: 'Short film',
  written: 'Written reflection',
}

type StoryRecord = {
  _id: string
  name: string
  productId: string
  personalStory?: boolean
  image?: string
  video?: string
  caption?: string
  text?: string
}

function readStory(record: StoryRecord, format: CustomerStory['format']): CustomerStory {
  return {
    id: record._id,
    format,
    approved: true,
    permissionRecord: 'Approval recorded',
    attribution: record.name || '',
    productId: record.productId || '',
    personalStory: record.personalStory,
    image: record.image,
    video: record.video,
    words: format === 'written' ? record.text : record.caption,
  }
}

function StoryArticle({ story }: { story: CustomerStory }) {
  const product = products.find(item => item.id === story.productId)
  const words = story.words?.trim()
  const longStory = words && words.length > 260
  const player = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = player.current
    if (!video) return
    const pauseWhenHidden = () => { if (document.hidden) video.pause() }
    document.addEventListener('visibilitychange', pauseWhenHidden)
    return () => {
      document.removeEventListener('visibilitychange', pauseWhenHidden)
      video.pause()
    }
  }, [story.format])

  return (
    <article className={`story-article story-article--${story.format}`}>
      {story.format === 'photo' && (
        <img src={story.image} alt={`Skincare photograph shared by ${story.attribution}`} loading="lazy" decoding="async" />
      )}
      {story.format === 'video' && (
        <video ref={player} src={story.video} poster={story.image} controls playsInline preload="none"
          aria-label={`Film shared by ${story.attribution}`} />
      )}
      <div className="story-article-copy">
        <p className="editorial-kicker">{formatLabels[story.format]}</p>
        <h3>{story.attribution}</h3>
        {words && (longStory
          ? <details><summary>Read the full story</summary><blockquote>{words}</blockquote></details>
          : <blockquote>{words}</blockquote>)}
        {product && <Link className="editorial-link" to={`/product/${product.slug}`}>{product.name}</Link>}
      </div>
    </article>
  )
}

export default function HomeCustomerExperiences({ standalone = false }: { standalone?: boolean }) {
  const [stories, setStories] = useState<CustomerStory[]>([])
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [format, setFormat] = useState<CustomerStory['format'] | 'all'>('all')

  useEffect(() => {
    const controller = new AbortController()
    const read = (path: string) => api<{ items: StoryRecord[] }>(path, 'GET', undefined, {}, controller.signal)
    void Promise.all([read('/content/media'), read('/content/reviews')])
      .then(([media, reviews]) => {
        if (controller.signal.aborted) return
        setStories([
          ...media.items.map(item => readStory(item, item.video ? 'video' : 'photo')),
          ...reviews.items.map(item => readStory(item, 'written')),
        ].filter(storyIsPublishable))
        setLoadState('ready')
      })
      .catch(() => { if (!controller.signal.aborted) setLoadState('error') })
    return () => controller.abort()
  }, [])

  const formats = [...new Set(stories.map(story => story.format))]
  const visible = standalone
    ? stories.filter(story => format === 'all' || story.format === format)
    : stories.slice(0, 2)

  return (
    <div className={standalone ? 'story-community story-community--page' : 'story-community'}>
      <SkincareInvitation standalone={standalone} />
      {visible.length > 0 && <section className="roundtwo-shell story-collection" aria-labelledby="published-stories-title">
        <div className="story-collection-heading">
          <h2 id="published-stories-title">Shared rituals.</h2>
          {standalone && formats.length > 1 && <div className="story-filters" role="group" aria-label="Filter stories by format">
            <button type="button" aria-pressed={format === 'all'} onClick={() => setFormat('all')}>All stories</button>
            {formats.map(item => <button key={item} type="button" aria-pressed={format === item} onClick={() => setFormat(item)}>{formatLabels[item]}</button>)}
          </div>}
        </div>
        <div className="story-articles">{visible.map(story => <StoryArticle key={story.id} story={story} />)}</div>
      </section>}
      {standalone && loadState !== 'loading' && !stories.length && <div className="roundtwo-shell story-empty">
        <p role="status">{loadState === 'error' ? 'Stories are temporarily unavailable.' : 'Our first community stories will appear here after review.'}</p>
      </div>}
    </div>
  )
}
