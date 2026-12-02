import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import NewsletterSignup from './NewsletterSignup'
import {useEditorialContent} from '@/lib/editorialContent'
import {editorialDefaults} from '@/data/editorialDefaults'
import { api } from '@/lib/api'
import { offer as fallbackOffer, privateReview } from '@/data/homepage'
import { inviteToHouse, type Invitation } from '@/lib/invitations'
import './StoreOverlayStyles.css'

let activeOffer=fallbackOffer
function dismissed() { try { return Date.now() - Number(localStorage.getItem('shenerio-invitation-dismissed') || 0) < 14 * 86400000 || sessionStorage.getItem('shenerio-invitation-shown') === '1' } catch { return true } }
function validInvitation(next: Invitation | null): Invitation | null {
  if (!next || !['offer', 'newsletter'].includes(next)) return null
  if (next === 'offer' && !activeOffer.approved && !privateReview) return null
  if (typeof document !== 'undefined' && document.querySelector('[role=dialog][aria-modal=true]:not([aria-hidden=true])')) return null
  return next
}

export default function Popups({ initialInvitation = null, onConsumedInitial }: { initialInvitation?: Invitation | null; onConsumedInitial?: () => void } = {}) {
  const {content:newsletter,disabled:newsletterDisabled}=useEditorialContent('newsletter-popup',editorialDefaults['newsletter-popup'])
  const location = useLocation()
  const [offer,setOffer]=useState(fallbackOffer)
  useEffect(()=>{let active=true;void api<{items:{name:string;text:string;code?:string}[]}>('/content/promotions').then(value=>{if(active&&value.items.length){const item=value.items[0];activeOffer={approved:true,title:item.name,copy:item.text,terms:item.code?'Code: '+item.code:'See campaign terms'};setOffer(activeOffer)}}).catch(()=>{});return()=>{active=false}},[])
  const [kind, setKind] = useState<Invitation | null>(() => validInvitation(initialInvitation)), [openedOn, setOpenedOn] = useState(location.pathname), launcher = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!initialInvitation) return
    onConsumedInitial?.()
  }, [initialInvitation, onConsumedInitial])
  useEffect(() => { const leave = () => setKind(null); window.addEventListener('hashchange', leave); return () => window.removeEventListener('hashchange', leave) }, [])
  useEffect(() => {
    const request = (event: Event) => { const next = (event as CustomEvent<Invitation>).detail; if (!['offer', 'newsletter'].includes(next) || document.querySelector('[role=dialog][aria-modal=true]:not([aria-hidden=true])')) return; if (next === 'offer' && !activeOffer.approved && !privateReview) return; launcher.current = document.activeElement as HTMLElement; setOpenedOn(location.pathname); setKind(next) }
    window.addEventListener('shenerio:invitation', request); return () => window.removeEventListener('shenerio:invitation', request)
  }, [location.pathname])
  useEffect(() => {
    if (location.pathname !== '/' || newsletterDisabled || dismissed()) return
    let timer = 0
    const check = () => {
      const active = document.activeElement, blocked = document.hidden || document.querySelector('[role=dialog][aria-modal=true]:not([aria-hidden=true])') || active?.closest('input,textarea,select,button,[role=tab]')
      const enough = scrollY > innerHeight && scrollY / (document.documentElement.scrollHeight - innerHeight) > .28
      if (dismissed()) return
      if (!blocked && enough) { try { sessionStorage.setItem('shenerio-invitation-shown', '1') } catch { return } inviteToHouse('newsletter'); return }
      timer = window.setTimeout(check, 5000)
    }
    timer = window.setTimeout(check, 35000); return () => clearTimeout(timer)
  }, [location.pathname, newsletterDisabled])
  function close() {
    setKind(null)
    if (kind !== 'newsletter') return
    try { sessionStorage.setItem('shenerio-invitation-shown', '1'); localStorage.setItem('shenerio-invitation-dismissed', String(Date.now())) } catch { /* Optional dismissal preferences. */ }
  }
  const newsletterImage = newsletter.images[0] || editorialDefaults['newsletter-popup'].images[0]
  return <Dialog.Root open={kind !== null && openedOn === location.pathname && !(kind==='newsletter'&&newsletterDisabled)} onOpenChange={open => { if (!open) close() }}><Dialog.Portal><Dialog.Overlay className={`store-modal-backdrop${kind === 'newsletter' ? ' store-modal-backdrop--newsletter' : ''}`} /><Dialog.Content aria-modal="true" className={`store-invitation store-invitation--${kind}`} onOpenAutoFocus={() => { launcher.current ??= document.activeElement as HTMLElement }} onCloseAutoFocus={event => {
    event.preventDefault()
    launcher.current?.focus({ preventScroll: true })
    launcher.current = null
  }}>
    <Dialog.Close className="store-modal-close" aria-label="Close invitation"><X size={19} strokeWidth={1.25} /></Dialog.Close>
    {kind === 'offer' && <div className="store-invitation-image"><img src="/assets/cream-lifestyle.jpg" alt="LUMICLEAR Radiance Cream in pink glass packaging." decoding="async" /></div>}
    <div className="store-invitation-copy"><p className="home-kicker">{kind==='newsletter'?newsletter.subtitle:'An invitation from SHENERIO'}</p><Dialog.Title>{kind === 'offer' ? offer.title : newsletter.title}</Dialog.Title><Dialog.Description>{kind === 'offer' ? offer.copy : newsletter.intro}</Dialog.Description>
      {kind === 'offer' ? <>{!activeOffer.approved && <p className="home-preview-note">Private offer layout. No promotion is active; terms await approval.</p>}<Link className="home-button" to="/shop" onClick={close}>Discover LUMICLEAR <span aria-hidden="true">↗</span></Link></> : <NewsletterSignup invitation />}
    </div>
    {kind === 'newsletter' && <div className="store-invitation-image"><img src={newsletterImage.src} alt={newsletterImage.alt} decoding="async" /></div>}
  </Dialog.Content></Dialog.Portal></Dialog.Root>
}
