import { useEffect, useRef, useState } from 'react'
import { privateReview } from '@/data/homepage'
import { canPublishEditorialFilm, type EditorialFilmData } from '@/data/editorialMedia'
import './EditorialFilm.css'

type Connection = EventTarget & { saveData?: boolean; effectiveType?: string }
export default function EditorialFilm({ film }: { film: EditorialFilmData }) {
  const section = useRef<HTMLElement>(null), player = useRef<HTMLVideoElement>(null)
  const [near, setNear] = useState(false), [visible, setVisible] = useState(false)
  const [allowAuto, setAllowAuto] = useState(false), [manual, setManual] = useState(false)
  const [paused, setPaused] = useState(false), [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false), [pageVisible, setPageVisible] = useState(!document.hidden)
  const [mobile, setMobile] = useState(() => matchMedia('(max-width: 767px)').matches)
  const publishable = canPublishEditorialFilm(film)
  useEffect(() => {
    const node = section.current
    if (!node || !publishable) return
    const warm = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); warm.disconnect() } }, { rootMargin: '400px' })
    const watch = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting && entry.intersectionRatio >= .2), { threshold: [0, .2] })
    warm.observe(node); watch.observe(node)
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const crop = matchMedia('(max-width: 767px)')
    const connection = (navigator as Navigator & { connection?: Connection }).connection
    const update = () => {
      setAllowAuto(!motion.matches && !connection?.saveData && !['slow-2g', '2g', '3g'].includes(connection?.effectiveType ?? ''))
      setPageVisible(!document.hidden)
      setMobile(crop.matches)
      if (document.hidden) player.current?.pause()
    }
    update(); motion.addEventListener('change', update); crop.addEventListener('change', update); connection?.addEventListener('change', update); document.addEventListener('visibilitychange', update)
    return () => { warm.disconnect(); watch.disconnect(); motion.removeEventListener('change', update); crop.removeEventListener('change', update); connection?.removeEventListener('change', update); document.removeEventListener('visibilitychange', update) }
  }, [publishable])
  const load = publishable && near && (allowAuto || manual) && !failed
  useEffect(() => {
    const video = player.current
    if (!video) return
    if (load && visible && pageVisible && !paused) void video.play().catch(() => setPlaying(false))
    else video.pause()
    return () => video.pause()
  }, [load, visible, pageVisible, paused, mobile])
  if (!publishable && !privateReview) return null
  return <section ref={section} className="editorial-film editorial-shell" aria-labelledby={`${film.id}-title`}>
    <div className="editorial-film-heading"><div><p className="editorial-kicker">{publishable ? 'The moving image' : 'Private film direction · footage required'}</p><h2 id={`${film.id}-title`}>{film.title}</h2></div>{!publishable && <p className="editorial-review">Poster only. This is not a completed film.</p>}</div>
    <div className="editorial-film-frame"><img src={film.poster} alt={film.posterAlt} width="1600" height="900" loading="lazy" />
      {publishable && <video ref={player} src={load ? mobile && film.mobileSrc ? film.mobileSrc : film.src : undefined} muted playsInline loop preload="none" poster={film.poster} autoPlay={allowAuto} aria-label={film.description} onPlay={() => { if (!visible || document.hidden) player.current?.pause(); else setPlaying(true) }} onPause={() => setPlaying(false)} onError={() => setFailed(true)} />}
      {publishable && !failed && <button type="button" onClick={() => { if (playing) setPaused(true); else { setManual(true); setPaused(false) } }}>{playing ? 'Pause film' : 'Play film'} <span aria-hidden="true">{playing ? 'Ⅱ' : '▷'}</span></button>}
    </div>
    {failed && <p role="status" className="editorial-review">The film is unavailable. The still image remains available.</p>}
    {!publishable && <details><summary>Film requirements for approval <span aria-hidden="true">+</span></summary><p>{film.requirements}</p></details>}
  </section>
}
