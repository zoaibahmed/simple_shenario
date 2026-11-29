import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { privateReview } from '@/data/homepage'
import { activeAnnouncements } from '@/data/announcements'
const messages=activeAnnouncements(privateReview)
export default function AnnouncementBar(){
  const [index,setIndex]=useState(0),[paused,setPaused]=useState(false),[interacting,setInteracting]=useState(false)
  const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches), options=useRef<HTMLDetailsElement>(null)
  useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)'),update=()=>setReduced(media.matches);media.addEventListener('change',update);return()=>media.removeEventListener('change',update)},[])
  useEffect(()=>{if(paused||interacting||reduced||messages.length<2)return;const timer=window.setInterval(()=>{if(!document.hidden)setIndex(value=>(value+1)%messages.length)},6000);return()=>clearInterval(timer)},[paused,interacting,reduced])
  useEffect(()=>{const close=(event:PointerEvent)=>{if(!options.current?.contains(event.target as Node)&&options.current)options.current.open=false};const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&options.current?.open){options.current.open=false;options.current.querySelector('summary')?.focus()}};document.addEventListener('pointerdown',close);document.addEventListener('keydown',escape);return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',escape)}},[])
  return <div className="store-announcement" onMouseEnter={()=>setInteracting(true)} onMouseLeave={()=>setInteracting(false)} onFocusCapture={()=>setInteracting(true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setInteracting(false)}}><Link key={index} to={messages[index].to} onClick={()=>{if(options.current)options.current.open=false}}>{messages[index].text}</Link><details ref={options}><summary aria-label="Announcement options">···</summary><div>{messages.map((message,i)=><button type="button" key={message.category} aria-pressed={i===index} onClick={()=>setIndex(i)}>{message.category}</button>)}<button type="button" onClick={()=>setPaused(value=>!value)}>{paused?'Resume announcements':'Pause announcements'}</button>{privateReview&&<small>Commercial announcements await approval.</small>}</div></details></div>
}
