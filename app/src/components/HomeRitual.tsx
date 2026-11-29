import { useEffect, useRef, useState } from 'react'
import { useNearbyMedia } from '@/lib/useNearbyMedia'
import { Link } from 'react-router'

const steps = [
  { name:'Treat', product:'LUMICLEAR TARGET SERUM', stem:'ritual-serum', alt:'A natural-skin close-up of serum applied to a cheek with a glass pipette.', text:'Begin with freshly cleansed skin. Apply Target Serum to the face and neck, then allow it to settle.', material:'/assets/house-serum-study-640.webp', materialAlt:'A glass pipette and transparent cosmetic liquid catching light.' },
  { name:'Nourish', product:'LUMICLEAR RADIANCE CREAM', stem:'home-nourish-application', alt:'The same editorial model gently applying a small amount of moisturiser to her cheek.', text:'Follow with Radiance Cream. Gently massage over the face and neck to complete your two-step routine.', material:'/assets/newsletter-care-detail.webp', materialAlt:'Illustrative moisturiser being gently spread across a hand in natural light.' },
]
export default function HomeRitual() {
  const [active,setActive]=useState(0),[busy,setBusy]=useState(false)
  const {ref,nearby}=useNearbyMedia(),images=useRef<(HTMLImageElement|null)[]>([]),materials=useRef<(HTMLImageElement|null)[]>([]),request=useRef(0)
  useEffect(()=>()=>{request.current++},[])
  async function choose(index:number){const token=++request.current;if(index===active){setBusy(false);return}setBusy(true);await Promise.allSettled([images.current[index],materials.current[index]].filter((image):image is HTMLImageElement=>Boolean(image)).map(image=>{image.loading='eager';return image.decode()}));if(token===request.current){setActive(index);setBusy(false)}}
  return <section ref={ref} className="home-ritual" id="home-ritual" aria-labelledby="home-ritual-title"><div className="home-shell">
    <div className="home-section-heading"><div><p className="home-kicker">The SHENERIO ritual</p><h2 id="home-ritual-title">Make everyday<br />care a ritual.</h2></div><p>Two steps. A quiet moment<br />to return to yourself.</p></div>
    <div className="home-application-story" data-step={active} aria-busy={busy}>
      <div className="home-ritual-selectors" role="group" aria-label="Skincare application steps">{steps.map((step,index)=><button key={step.name} type="button" aria-pressed={active===index} onClick={()=>void choose(index)} onKeyDown={event=>{if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();void choose(1-index);event.currentTarget.parentElement?.querySelectorAll('button')[1-index]?.focus()}}}><small>0{index+1}</small>{step.name}</button>)}</div>
      <div className="home-application-scenes">{steps.map((step,index)=><article className="home-application" key={step.name} data-active={active===index} aria-hidden={active!==index} inert={active!==index}><figure><img decoding="async" src={`/assets/${step.stem}-1000.webp`} srcSet={`/assets/${step.stem}-640.webp 640w, /assets/${step.stem}-1000.webp 1000w, /assets/${step.stem}-1400.webp 1400w`} sizes="(max-width:767px) 100vw, 58vw" alt={step.alt} width="1200" height="1500" ref={element=>{images.current[index]=element}} loading={nearby?'eager':'lazy'} /><figcaption>0{index+1} / {step.name}</figcaption></figure><div className="home-application-copy"><p className="home-kicker">{step.product}</p><h3>{step.name}.</h3><p>{step.text}</p><figure className="home-ritual-material"><img ref={element=>{materials.current[index]=element}} src={step.material} srcSet={index===0?'/assets/house-serum-study-640.webp 640w, /assets/house-serum-study-1400.webp 1400w':undefined} sizes="(max-width:767px) calc(100vw - 90px), 31vw" alt={step.materialAlt} width="640" height="200" loading={nearby?'eager':'lazy'} /></figure></div></article>)}</div>
    </div>
    <div className="home-ritual-ending"><p>One considered daily practice.</p><Link className="home-button" to="/the-ritual">Discover the ritual <span aria-hidden="true">↗</span></Link></div>
  </div></section>
}
