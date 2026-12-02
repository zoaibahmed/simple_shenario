import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { Feedback } from './Feedback'
import { api } from '@/lib/api'
import './StoreOverlayStyles.css'

type Subscription = { status: string; unsubscribeToken?: string }

export default function NewsletterSignup({ invitation = false }: { invitation?: boolean }) {
  const id = useId()
  const form = useRef<HTMLFormElement>(null)
  const request = useRef<AbortController | null>(null)
  const [state, setState] = useState<'idle' | 'pending' | 'subscribed' | 'email' | 'consent' | 'error'>('idle')
  const [unsubscribeToken, setUnsubscribeToken] = useState('')
  const pending = state === 'pending'
  useEffect(() => () => request.current?.abort(), [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (request.current) return
    const values = new FormData(event.currentTarget)
    const email = String(values.get('email') ?? '').trim()
    const consent = values.get('consent') === 'on'
    const field = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254
      ? 'email' : !consent ? 'consent' : null
    if (field) {
      setState(field)
      form.current?.querySelector<HTMLElement>(`[name=${field}]`)?.focus()
      return
    }

    const controller = new AbortController()
    request.current = controller
    setState('pending')
    const timeout = window.setTimeout(() => {
      controller.abort()
      setState('error')
    }, 12000)
    try {
      const result = await api<Subscription>('/newsletter', 'POST', { email, consent }, {}, controller.signal)
      if (controller.signal.aborted) return
      if (result.status !== 'subscribed') {
        setState('error')
        return
      }
      setUnsubscribeToken(result.unsubscribeToken ?? '')
      setState('subscribed')
      try { sessionStorage.setItem('shenerio-invitation-shown', '1') } catch { /* The subscription is already saved. */ }
    } catch {
      if (!controller.signal.aborted) setState('error')
    } finally {
      window.clearTimeout(timeout)
      request.current = null
    }
  }

  const button = <button type="submit" disabled={pending || state === 'subscribed'}>
    {pending ? 'Subscribing…' : state === 'subscribed' ? 'Subscribed' : invitation ? 'Subscribe' : 'Join the community'}
    <ArrowRight size={16} strokeWidth={1.4} aria-hidden="true" />
  </button>

  return <form ref={form} className={`store-newsletter-form${invitation ? ' store-newsletter-form--invitation' : ''}`} onSubmit={submit} noValidate onChange={() => { if (!pending) setState('idle') }}>
    <label htmlFor={id}>Your email address</label>
    <div className="store-newsletter-input">
      <input id={id} name="email" type="email" autoComplete="email" placeholder="you@example.com" required maxLength={254} disabled={pending} aria-invalid={state === 'email' || undefined} aria-describedby={state === 'email' ? `${id}-status` : undefined} />
      {!invitation && button}
    </div>
    <label className="store-newsletter-consent">
      <input type="checkbox" name="consent" required disabled={pending} aria-invalid={state === 'consent' || undefined} aria-describedby={state === 'consent' ? `${id}-status` : undefined} />
      <span>I would like to receive SHENERIO news and selected updates by email.</span>
    </label>
    {invitation && button}
    <p>You may unsubscribe at any time. <Link to="/privacy-policy">Privacy information</Link>.</p>
    <div id={`${id}-status`}>
      {state === 'subscribed' && <Feedback tone="success" title="Welcome to the community">
        Your subscription is confirmed.{unsubscribeToken && <> <Link to={`/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`}>Unsubscribe</Link></>}
      </Feedback>}
      {(state === 'email' || state === 'consent') && <Feedback tone="error" title="Check your details">
        {state === 'email' ? 'Enter a valid email address.' : 'Select email consent to receive SHENERIO updates.'}
      </Feedback>}
      {state === 'error' && <Feedback tone="error" title="We couldn’t confirm your subscription">The service may be temporarily unavailable. Please try again.</Feedback>}
    </div>
  </form>
}
