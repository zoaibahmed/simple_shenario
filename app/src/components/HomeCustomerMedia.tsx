import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { AlignLeft, Camera, Film } from 'lucide-react'
import { customerComparisons, customerStories, comparisonIsPublishable, privateReview, storyIsPublishable } from '@/data/homepage'
import { products } from '@/data/products'

const formats=['photo','video','written'] as const
type Format=typeof formats[number]
const labels={photo:'Photography',video:'Film',written:'Written experiences'}
const requirements = {
  photo:{title:'A personal perspective on care.',items:['Original customer photography','Permission and approved attribution','A clear LUMICLEAR product association']},
  video:{title:'Everyday care, in their own frame.',items:['Original customer film and poster','Permission for image, voice and music','Client review before publication']},
  written:{title:'Stories, in their own words.',items:['Genuine, verbatim customer words','Reviewed attribution and product context','Written permission to publish']},
}
const icons={photo:Camera,video:Film,written:AlignLeft}
export function HomeCustomerStories() {
  const [format,setFormat]=useState<Format>('photo'),[index,setIndex]=useState(0),[busy,setBusy]=useState(false)
  const player=useRef<HTMLVideoElement>(null),request=useRef(0)
  const approved=customerStories.filter(storyIsPublishable),matching=approved.filter(item=>item.format===format)
  const story=matching[index%Math.max(1,matching.length)]??(!privateReview?approved[0]:undefined)
  const current=story?.format??format,product=products.find(item=>item.id===story?.productId),Icon=icons[current]
  useEffect(()=>()=>{request.current++},[])
  useEffect(()=>{const video=player.current;if(!video)return;const hide=()=>{if(document.hidden)video.pause()};const observer=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)video.pause()});const modals=new MutationObserver(()=>{if(document.querySelector('[role=dialog][aria-modal=true]:not([aria-hidden=true])'))video.pause()});observer.observe(video);modals.observe(document.body,{subtree:true,childList:true});document.addEventListener('visibilitychange',hide);return()=>{video.pause();observer.disconnect();modals.disconnect();document.removeEventListener('visibilitychange',hide)}},[story?.id])
  if(!approved.length&&!privateReview)return null
  async function choose(next:Format,position=0){player.current?.pause();const token=++request.current;const selection=approved.filter(item=>item.format===next)[position];if(selection?.image){setBusy(true);const image=new Image();image.src=selection.image;await image.decode().catch(()=>{})}if(token===request.current){setFormat(next);setIndex(position);setBusy(false)}}
  return <section className="home-customers home-shell" aria-labelledby="customer-story-title" data-content-state={story?'approved':'private-preview'} aria-busy={busy}>
    <div className="home-customer-introduction"><p className="home-kicker">The SHENERIO community</p><h2 id="customer-story-title">A ritual,<br />made personal.</h2><p>Everyday care, seen through individual perspectives.</p>
      <div className="home-customer-formats" role="group" aria-label="Customer story format">{formats.filter(item=>privateReview||approved.some(story=>story.format===item)).map(item=><button type="button" key={item} aria-pressed={current===item} onClick={()=>void choose(item)}>{labels[item]}</button>)}</div>
      {!story&&<p className="home-customer-private-note">Private content direction. Genuine customer {current==='photo'?'photography':current==='video'?'films':'experiences'} and permissions are still required.</p>}
      {story&&matching.length>1&&<div className="home-customer-nav"><button type="button" aria-label="Previous customer story" onClick={()=>void choose(current,(index+matching.length-1)%matching.length)}>←</button><span>{index+1} / {matching.length}</span><button type="button" aria-label="Next customer story" onClick={()=>void choose(current,(index+1)%matching.length)}>→</button></div>}
      <div className="home-customer-context"><span>{story?'Within this story':'Discover the collection'}</span><Link to={product?`/product/${product.slug}`:'/shop'}>{product?.name??'The LUMICLEAR collection'} <span aria-hidden="true">↗</span></Link></div>
    </div>
    <figure className="home-customer-feature" data-format={current}>
      <div className="home-customer-scene" key={story?.id??format}>{story?story.format==='written'?<div className="home-customer-manuscript"><AlignLeft aria-hidden="true" size={26} strokeWidth={1.1} /><blockquote>{story.words}</blockquote></div>:story.format==='video'?<video ref={player} src={story.video} poster={story.image} controls playsInline preload="none" aria-label={`Customer film: ${story.attribution}`} />:<img decoding="async" src={story.image} alt={`Customer photograph: ${story.attribution}`} loading="lazy" />:
        <div className={`home-customer-brief home-customer-brief--${current}`}>
          {current!=='written'&&<img src="/assets/community-study-1200.webp" srcSet="/assets/community-study-640.webp 640w, /assets/community-study-1200.webp 1200w" sizes="(max-width:767px) 100vw, 48vw" alt="Illustrative editorial hands and serum photography. Not a SHENERIO customer or result." loading="lazy" width="1200" height="800" />}
          <div><Icon size={27} strokeWidth={1.1} aria-hidden="true" /><p className="home-customer-brief-label">{current==='photo'?'Photography direction':current==='video'?'Customer film direction':'Written experience direction'}</p><h3>{requirements[current].title}</h3><ul>{requirements[current].items.map(item=><li key={item}>{item}</li>)}</ul></div>
        </div>}
      </div>
      <figcaption>{story?story.attribution:current==='photo'?'Illustrative editorial layout · not customer evidence':current==='video'?'Private film placement · no customer film supplied':'Private editorial placement · no testimonial presented'}</figcaption>
    </figure>
    <div className="home-customer-selections" role="group" aria-label={story?'Browse approved customer media':'Review customer media formats'}>{story?approved.slice(0,4).map(item=>{const Mark=icons[item.format];return <button type="button" key={item.id} aria-label={`${labels[item.format]}: ${item.attribution}`} aria-pressed={story.id===item.id} onClick={()=>void choose(item.format,approved.filter(record=>record.format===item.format).indexOf(item))}>{item.image?<img src={item.image} alt="" loading="lazy" />:<span><Mark size={26} strokeWidth={1.1} aria-hidden="true" /></span>}<small>{labels[item.format]}</small></button>}):formats.map(item=>{const Mark=icons[item];return <button type="button" key={item} aria-label={`Review ${labels[item].toLowerCase()} direction`} aria-pressed={current===item} onClick={()=>void choose(item)}><span><Mark size={26} strokeWidth={1.1} aria-hidden="true" /></span><small>{labels[item]}</small></button>})}</div>
  </section>
}

export function HomeComparisons() {
  const approved=customerComparisons.filter(comparisonIsPublishable).slice(0,5), slots=approved.length>=4?approved:Array.from({length:4},(_,index)=>approved[index]??null)
  const track=useRef<HTMLDivElement>(null), [position,setPosition]=useState(0),[overflow,setOverflow]=useState(false)
  useEffect(()=>{const node=track.current;if(!node)return;const update=()=>setOverflow(node.scrollWidth>node.clientWidth+1);const observer=new ResizeObserver(update);observer.observe(node);update();return()=>observer.disconnect()},[])
  if(approved.length<4 && !privateReview)return null
  function move(index:number){const node=track.current;if(!node)return;const children=Array.from(node.children) as HTMLElement[];const target=Math.max(0,Math.min(children.length-1,index));node.scrollTo({left:children[target].offsetLeft-children[0].offsetLeft,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
  return <section className="home-comparisons" aria-labelledby="comparisons-title" data-content-state={approved.length>=4?'approved':'private-preview'}><div className="home-shell"><div className="home-section-heading"><div><p className="home-kicker">Customer perspectives</p><h2 id="comparisons-title">Before &amp; after.</h2></div>{approved.length<4 && <small className="home-preview-note">Private layout review.<br />Genuine customer photographs await approval.</small>}</div>
    <div className="home-comparison-track" ref={track} style={{gridTemplateColumns:`repeat(${slots.length},minmax(0,1fr))`}} tabIndex={0} role="region" aria-label="Customer comparison pairs" onKeyDown={event=>{if(event.target!==event.currentTarget || !overflow)return;const next=event.key==='ArrowRight'?position+1:event.key==='ArrowLeft'?position-1:event.key==='Home'?0:event.key==='End'?slots.length-1:null;if(next!==null){event.preventDefault();move(next)}}} onScroll={event=>{const node=event.currentTarget,first=node.children[0] as HTMLElement;const distances=Array.from(node.children,item=>Math.abs((item as HTMLElement).offsetLeft-first.offsetLeft-node.scrollLeft));setPosition(distances.indexOf(Math.min(...distances)))}}>{slots.map((item,index)=><article key={item?.id ?? index}><div className="home-comparison-pair">{(['Before','After'] as const).map(label=><figure key={label}><span>{label}</span>{item?<img decoding="async" src={label==='Before'?item.before:item.after} alt={`${label}: ${item.caption}`} loading="lazy" />:<div className="home-comparison-reserve" role="img" aria-label={`${label} image reserved; no customer result supplied`}><Camera size={23} strokeWidth={1} aria-hidden="true" /><span>1600 × 2000<br />Original photograph</span></div>}</figure>)}</div><p>{item?item.caption:`Comparison 0${index+1}`}<small>{item?products.find(p=>p.id===item.productId)?.name:'Customer photography required'}</small></p></article>)}</div>
    {overflow && <div className="home-comparison-controls"><span aria-live="polite">0{position+1} / 0{slots.length}</span><div><button type="button" aria-label="Previous comparison" disabled={position===0} onClick={()=>move(position-1)}>←</button><button type="button" aria-label="Next comparison" disabled={position===slots.length-1} onClick={()=>move(position+1)}>→</button></div></div>}
    {privateReview&&approved.length<4&&<details className="home-comparison-spec"><summary>Customer image specifications &amp; publication checklist <span aria-hidden="true">+</span></summary><div><p>Supply four or five genuine pairs: each photograph at least 1600 × 2000px, portrait 4:5, sRGB JPG or WebP. Match camera angle, distance, skin area, lighting and crop. Supply the original files without filters, retouching or synthetic transformations.</p><ul><li>Written customer permission and approved attribution.</li><li>Authenticity records, capture dates and product/routine context.</li><li>Reviewed evidence supporting any proposed outcome claim.</li><li>Client content and claims approval before publication.</li></ul></div></details>}
  </div></section>
}
