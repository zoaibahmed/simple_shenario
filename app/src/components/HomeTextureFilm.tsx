import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { filmIsPublishable, privateReview, textureFilm } from '@/data/homepage'

type Connection = EventTarget & { saveData?: boolean; effectiveType?: string }
const chapters = [{ name:'Liquid',time:0 },{ name:'Nourishment',time:3.3 },{ name:'Touch',time:6.7 }]
export default function HomeTextureFilm() {
  const section=useRef<HTMLElement>(null),video=useRef<HTMLVideoElement>(null),seek=useRef<number|null>(null)
  const [visible,setVisible]=useState(false),[entered,setEntered]=useState(false),[fallback,setFallback]=useState(true),[manual,setManual]=useState(false),[paused,setPaused]=useState(false),[playing,setPlaying]=useState(false),[pageVisible,setPageVisible]=useState(!document.hidden),[overlay,setOverlay]=useState(false),[failed,setFailed]=useState(false),[chapter,setChapter]=useState(0)
  const [mobile,setMobile]=useState(()=>matchMedia('(max-width:767px)').matches)
  const approved=filmIsPublishable(textureFilm),usable=approved || privateReview && textureFilm.previewCleared
  const source=usable && entered && (!fallback || manual) && !failed
  useEffect(()=>{
    const node=section.current;if(!node)return
    const observer=new IntersectionObserver(([entry])=>{const shown=entry.isIntersecting&&entry.intersectionRatio>.18;setVisible(shown);if(shown)setEntered(true)},{threshold:[0,.18]});observer.observe(node)
    const media=matchMedia('(prefers-reduced-motion: reduce)'),crop=matchMedia('(max-width:767px)'),connection=(navigator as Navigator & {connection?:Connection}).connection
    const update=()=>{const limited=media.matches||Boolean(connection?.saveData)||['slow-2g','2g','3g'].includes(connection?.effectiveType??'');setFallback(limited);if(limited){setManual(false);video.current?.pause()}setPageVisible(!document.hidden);setMobile(crop.matches);if(document.hidden)video.current?.pause()}
    const modals=new MutationObserver(()=>setOverlay(Boolean(document.querySelector('[role=dialog][aria-modal=true]:not([aria-hidden=true])'))));modals.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-hidden','data-state']})
    update();media.addEventListener('change',update);crop.addEventListener('change',update);connection?.addEventListener('change',update);document.addEventListener('visibilitychange',update)
    return()=>{observer.disconnect();modals.disconnect();media.removeEventListener('change',update);crop.removeEventListener('change',update);connection?.removeEventListener('change',update);document.removeEventListener('visibilitychange',update)}
  },[])
  useEffect(()=>{const player=video.current;if(!player)return;if(source&&visible&&!paused&&pageVisible&&!overlay)void player.play().catch(()=>setPlaying(false));else player.pause();return()=>player.pause()},[source,visible,paused,pageVisible,overlay,mobile])
  if(!usable)return null
  function choose(index:number){seek.current=chapters[index].time;setManual(true);setPaused(false);const player=video.current;if(player?.readyState&&player.duration){player.currentTime=seek.current;seek.current=null;void player.play().catch(()=>setPlaying(false))}}
  return <section className="home-film" ref={section} aria-labelledby="home-film-title" data-content-state={approved?'approved':'private-film-review'}>
    <div className="home-film-media" data-playing={playing}>
      <picture><source media="(max-width:767px)" srcSet={textureFilm.mobilePoster} /><img src={textureFilm.poster} alt="A glass pipette dispensing clear cosmetic serum towards an open palm." width="1440" height="810" loading="lazy" /></picture>
      <video ref={video} src={source?mobile?textureFilm.mobileSrc:textureFilm.src:undefined} poster={mobile?textureFilm.mobilePoster:textureFilm.poster} muted autoPlay={!fallback} playsInline loop preload="none" width="1440" height="810" onLoadedData={event=>{event.currentTarget.dataset.hasFrame='true'}} onLoadedMetadata={event=>{if(seek.current!==null){event.currentTarget.currentTime=seek.current;seek.current=null}}} onTimeUpdate={event=>{const time=event.currentTarget.currentTime;setChapter(time>=6.7?2:time>=3.3?1:0)}} onSeeked={event=>{const time=event.currentTarget.currentTime;setChapter(time>=6.7?2:time>=3.3?1:0)}} onPlay={()=>{if(!visible||document.hidden||overlay)video.current?.pause();else setPlaying(true)}} onPause={()=>setPlaying(false)} onError={()=>{setFailed(true);setPlaying(false)}} aria-label={textureFilm.description} />
      <div className="home-film-heading home-shell"><div><p className="home-kicker">Light. Texture. Care.</p><h2 id="home-film-title">Skincare you can feel.</h2></div><p>From the fluid touch of serum to the comforting texture of cream. Two considered formulations, one everyday ritual.</p></div>
      <div className="home-film-caption"><span>Light in motion</span><span className="home-film-chapter" key={chapters[chapter].name} aria-hidden="true">{chapters[chapter].name}</span></div>
    </div>
    <div className="home-film-transport home-shell"><div className="home-film-chapters" role="group" aria-label="Explore film chapters">{chapters.map((item,index)=><button type="button" key={item.name} aria-pressed={chapter===index} disabled={failed} onClick={()=>choose(index)}><small>0{index+1}</small>{item.name}</button>)}</div><button type="button" className="home-film-control" disabled={failed} onClick={()=>{if(playing)setPaused(true);else{setManual(true);setPaused(false)}}}>{playing?<Pause size={15} strokeWidth={1.3} />:<Play size={15} strokeWidth={1.3} />}<span>{failed?'Film unavailable':playing?'Pause film':'Play film'}</span></button></div>
    {failed&&<p className="home-film-error home-shell" role="status">The film is temporarily unavailable. Please try again later.</p>}
    {privateReview&&!approved&&<details className="home-film-spec home-shell"><summary>Private film selection &amp; editorial copy review <span aria-hidden="true">+</span></summary><p>This 10.7-second edit contains genuine licensed skincare footage, not animated photographs. It illustrates serum dispensing, moisturiser on a hand and facial application; it does not show the actual LUMICLEAR formulas. Client approval of this film and the proposed supporting copy is required. A bespoke production still needs clear serum flowing on ivory glass and a cream macro spread, filmed from the actual formulations. Supply silent desktop and portrait masters, clean looping handles, posters, usage rights and model releases. This selection remains inactive in public mode.</p></details>}
  </section>
}
