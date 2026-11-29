import {Feedback} from "./Feedback"
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { privateReview } from '@/data/homepage'
import './StoreOverlayStyles.css'

export default function NewsletterSignup() {
  const id=useId(), form=useRef<HTMLFormElement>(null), request=useRef<AbortController|null>(null)
  const [state,setState]=useState<'idle'|'pending'|'subscribed'|'invalid'|'unavailable'|'error'>('idle')
  const [invalidField,setInvalidField]=useState<'email'|'consent'|null>(null)
  useEffect(()=>()=>request.current?.abort(),[])
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(state==='pending')return
    const values=new FormData(event.currentTarget), email=String(values.get('email')??'').trim(), consent=values.get('consent')==='on'
    const validEmail=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    if(!validEmail || !consent){setState('invalid');setInvalidField(validEmail?'consent':'email');form.current?.querySelector<HTMLElement>(validEmail?'input[type=checkbox]':'input[type=email]')?.focus();return}
    const endpoint=import.meta.env.VITE_NEWSLETTER_ENDPOINT
    if(!endpoint){setState('unavailable');return}
    setState('pending')
    request.current?.abort();const controller=new AbortController();request.current=controller;const timeout=window.setTimeout(()=>{if(!controller.signal.aborted){controller.abort();setState('error')}},12000)
    try{const response=await fetch(endpoint,{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({email,consent})});const result=await response.json();if(!controller.signal.aborted)setState(response.ok && result.status==='subscribed'?'subscribed':'error')}catch{if(!controller.signal.aborted)setState('error')}finally{window.clearTimeout(timeout)}
  }
  if(!import.meta.env.VITE_NEWSLETTER_ENDPOINT&&!privateReview)return <div className="store-newsletter-unavailable"><p>Subscriptions are currently unavailable.</p><p>Please visit again for new collections and skincare perspectives. No email address is collected here.</p></div>
  return <form ref={form} className="store-newsletter-form" onSubmit={submit} noValidate onChange={()=>{if(state!=='pending')setState('idle')}}>
    <label htmlFor={id}>Your email address</label><div className="store-newsletter-input"><input id={id} name="email" type="email" autoComplete="email" placeholder="Email address" required maxLength={254} disabled={state==='pending'} aria-invalid={state==='invalid'&&invalidField==='email'} aria-describedby={`${id}-status`} /><button type="submit" disabled={state==='pending'}>{state==='pending'?'Joining…':'Join the community'} <span aria-hidden="true">↗</span></button></div>
    <label className="store-newsletter-consent"><input type="checkbox" name="consent" required disabled={state==='pending'} aria-invalid={state==='invalid'&&invalidField==='consent'} aria-describedby={`${id}-status`} />I would like to receive SHENERIO news and selected updates by email.</label>
    <p>You may unsubscribe at any time. <Link to="/privacy-policy">Privacy information</Link>.</p>
    <div id={`${id}-status`}>
      {state==='subscribed'?<Feedback tone="success" title="Welcome to the community">Your subscription is confirmed. You can unsubscribe at any time.</Feedback>:
       state==='invalid'?<Feedback tone="error" title="One small detail">{invalidField==='email'?'Enter a valid email address.':'Select email consent to receive SHENERIO updates.'}</Feedback>:
       state==='unavailable'?<Feedback title="Subscriptions are not connected yet">Your email has not been submitted or saved. Please return later.</Feedback>:
       state==='error'?<Feedback tone="error" title="We couldn’t confirm your subscription">Please try again. Your subscription is confirmed only after a successful response.</Feedback>:
       !import.meta.env.VITE_NEWSLETTER_ENDPOINT?<p className="store-form-status">Private form review. Subscriptions await connection.</p>:null}
    </div>
  </form>
}
