import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

let scrollEngine: Lenis | null = null
const positions = new Map<string, number>()
export default function SiteMotion() {
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)'), mouse = matchMedia('(pointer:fine)')
    const setup = () => {
      scrollEngine?.destroy(); scrollEngine = null
      if (!preference.matches && mouse.matches) scrollEngine = new Lenis({ autoRaf:true, lerp:.11, smoothWheel:true, syncTouch:false, anchors:false, prevent:node=>Boolean(node.closest('[role="dialog"],textarea,select,[data-lenis-prevent]')) })
      syncModal()
    }
    const syncModal = () => {
      const blocked = Boolean(document.querySelector('[role="dialog"][aria-modal="true"]:not([aria-hidden="true"])')) || getComputedStyle(document.body).overflow === 'hidden'
      if (blocked) scrollEngine?.stop(); else scrollEngine?.start()
    }
    setup()
    const observer = new MutationObserver(syncModal)
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-hidden','aria-modal','style']})
    preference.addEventListener('change',setup); mouse.addEventListener('change',setup)
    const previous = history.scrollRestoration; history.scrollRestoration = 'manual'
    return () => { observer.disconnect(); preference.removeEventListener('change',setup); mouse.removeEventListener('change',setup); scrollEngine?.destroy(); scrollEngine=null; history.scrollRestoration=previous }
  },[])
  return null
}
export function RouteEntrance({children}:{children:ReactNode}) {
  const location=useLocation(), navigation=useNavigationType(), node=useRef<HTMLDivElement>(null), path=useRef('')
  useLayoutEffect(()=>{
    const element=node.current;if(!element)return
    const entryKey=location.key+'|'+location.pathname+'|'+location.hash
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    const anchor=location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null
    const offset=Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--storefront-offset')) || 116
    const top=anchor ? anchor.getBoundingClientRect().top+scrollY-offset-20 : navigation==='POP' ? positions.get(entryKey) ?? 0 : 0
    if(scrollEngine)scrollEngine.scrollTo(top,{immediate:true,force:true});else window.scrollTo({top,behavior:'instant'})
    let animation:Animation|undefined
    if(path.current!==location.pathname){
      path.current=location.pathname
      if(!reduced)animation=element.animate([{opacity:.65,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}],{duration:480,easing:'cubic-bezier(.22,.7,.2,1)'})
      if(!anchor){const heading=element.querySelector<HTMLElement>('h1');heading?.setAttribute('tabindex','-1');heading?.focus({preventScroll:true})}
    }
    return()=>{positions.set(entryKey,window.scrollY);animation?.cancel()}
  },[location.key,location.pathname,location.hash,navigation])
  return <div ref={node} className="route-content">{children}</div>
}
