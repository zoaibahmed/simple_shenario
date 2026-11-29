import { useEffect, useRef, useState } from 'react'
import Reveal from '@/components/Reveal'
import { filmIsPublishable, privateReview } from '@/data/homepage'

type HomepageFilm = {
  approved: boolean
  previewCleared?: boolean
  rightsRecord: string
  src: string
  mobileSrc?: string
  poster: string
  mobilePoster?: string
  description: string
}

type Connection = EventTarget & { saveData?: boolean }

export default function HomeVideoBand({ film, eyebrow, title }: { film: HomepageFilm; eyebrow: string; title: string }) {
  const section = useRef<HTMLElement>(null)
  const player = useRef<HTMLVideoElement>(null)
  const [nearby, setNearby] = useState(false)
  const [visible, setVisible] = useState(false)
  const [pageVisible, setPageVisible] = useState(!document.hidden)
  const [playing, setPlaying] = useState(false)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [saveData] = useState(() => Boolean((navigator as Navigator & { connection?: Connection }).connection?.saveData))
  const [mobile, setMobile] = useState(() => matchMedia('(max-width: 767px)').matches)
  const approved = filmIsPublishable(film)
  const review = privateReview && Boolean(film.previewCleared)
  const usable = approved || review
  const showStill = !usable || reduced || saveData || failed

  useEffect(() => {
    const node = section.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting && entry.intersectionRatio >= 0.12)
      if (entry.isIntersecting) setNearby(true)
    }, { threshold: [0, 0.12], rootMargin: '240px 0px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const crop = matchMedia('(max-width: 767px)')
    const update = () => {
      setReduced(media.matches)
      setMobile(crop.matches)
      setPageVisible(!document.hidden)
      if (media.matches || document.hidden) player.current?.pause()
    }
    update()
    media.addEventListener('change', update)
    crop.addEventListener('change', update)
    document.addEventListener('visibilitychange', update)
    return () => {
      media.removeEventListener('change', update)
      crop.removeEventListener('change', update)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  useEffect(() => {
    const video = player.current
    if (!video) return
    if (!showStill && nearby && visible && pageVisible) {
      void video.play().catch(() => setPlaying(false))
    } else {
      video.pause()
    }
    return () => video.pause()
  }, [nearby, visible, pageVisible, showStill, mobile])

  return (
    <section
      ref={section}
      className="relative h-[340px] w-full overflow-hidden bg-[hsl(var(--blush-soft))] sm:h-[360px] md:h-[380px] xl:h-[440px]"
      aria-label={title}
      data-content-state={approved ? 'approved' : review ? 'private-film-review' : 'still'}
      data-playing={playing}
    >
      <picture>
        {film.mobilePoster && <source media="(max-width: 767px)" srcSet={film.mobilePoster} />}
        <img className="absolute inset-0 h-full w-full object-cover object-[center_80%] md:object-center" src={film.poster} alt="" width="1440" height="810" loading="lazy" decoding="async" />
      </picture>
      {!showStill && nearby && (
        <video
          ref={player}
          className={`absolute inset-0 h-full w-full object-cover object-[center_80%] md:object-center transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`}
          src={mobile && film.mobileSrc ? film.mobileSrc : film.src}
          poster={mobile && film.mobilePoster ? film.mobilePoster : film.poster}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={film.description}
          onLoadStart={() => setReady(false)}
          onLoadedMetadata={event => {
            event.currentTarget.dataset.duration = String(event.currentTarget.duration)
          }}
          onLoadedData={event => {
            event.currentTarget.dataset.hasFrame = 'true'
            setReady(true)
          }}
          onPlay={() => {
            if (!visible || !pageVisible) player.current?.pause()
            else setPlaying(true)
          }}
          onPause={() => setPlaying(false)}
          onError={() => {
            setFailed(true)
            setPlaying(false)
          }}
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-[hsl(var(--ink))]/25" />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center">
        <Reveal>
          <p className="text-[11px] tracking-luxe text-white/90 drop-shadow-[0_1px_10px_rgba(0,0,0,0.28)]">{eyebrow}</p>
          <h2 className="mt-4 font-display text-[34px] font-light leading-[1.12] text-white drop-shadow-[0_1px_14px_rgba(0,0,0,0.28)] md:text-[48px]">{title}</h2>
        </Reveal>
      </div>
      {review && !approved && <p className="absolute bottom-5 left-5 max-w-[65%] rounded-lg bg-white/90 px-3 py-2 text-[10px] text-[hsl(var(--ink))]">Private film preview - illustrative skincare footage</p>}
      {failed && <p className="absolute bottom-5 right-5 bg-white/85 px-3 py-2 text-xs" role="status">Film unavailable</p>}
    </section>
  )
}
