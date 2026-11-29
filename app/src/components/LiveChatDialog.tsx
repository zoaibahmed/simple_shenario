import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import './StoreOverlayStyles.css'
import DemoConversation from './DemoConversation'
import SupportConversation from './SupportConversation'
import { privateReview } from '@/data/homepage'

const initial = { name: '', contact: '', country: '', message: '' }

export default function LiveChatDialog({
  open,
  onOpenChange,
  onRestoreFocus,
}: {
  open: boolean
  onOpenChange: (next: boolean) => void
  onRestoreFocus: () => boolean
}) {
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [state, setState] = useState<'form' | 'pending' | 'offline' | 'connected' | 'demo'>('form')
  const [conversation, setConversation] = useState('')
  const [conversationToken, setConversationToken] = useState('')
  const formRef = useRef<HTMLFormElement>(null)
  const request = useRef<AbortController | null>(null)

  useEffect(() => () => request.current?.abort(), [])

  const change = useCallback(
    (next: boolean) => {
      onOpenChange(next)
      if (!next) {
        request.current?.abort()
        setState('form')
        setForm(initial)
        setErrors({})
        setConversation('');setConversationToken('')
      }
    },
    [onOpenChange],
  )

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const invalid: Record<string, string> = {}
    if (!form.name.trim()) invalid.name = 'Enter your full name.'
    const digits = form.contact.replace(/\D/g, '').length
    const phone = /^\+?[\d\s().-]+$/.test(form.contact) && digits >= 7 && digits <= 15
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contact) && !phone) {
      invalid.contact = 'Enter a valid email address or telephone number.'
    }
    if (!form.country.trim()) invalid.country = 'Enter your country or region.'
    if (!form.message.trim()) invalid.message = 'Enter your enquiry.'
    setErrors(invalid)
    const first = Object.keys(invalid)[0]
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }
    const endpoint = import.meta.env.VITE_CHAT_ENDPOINT
    if (!endpoint) {
      setState(privateReview ? 'demo' : 'offline')
      return
    }
    setState('pending')
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const result = await response.json()
      if (controller.signal.aborted) return
      if (response.ok && result.id && result.token) {setConversation(result.id);setConversationToken(result.token);setState('connected')}
      else if (response.ok && result.status === 'connected' && new URL(result.conversationUrl).protocol === 'https:') {
        setConversation(result.conversationUrl)
        setState('connected')
      } else {
        setState('offline')
      }
    } catch {
      if (!controller.signal.aborted) setState('offline')
    }
  }

  const field = (name: string) => ({
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `care-${name}-error` : undefined,
  })
  const error = (name: string) =>
    errors[name] && (
      <small className="store-field-error" id={`care-${name}-error`}>
        {errors[name]}
      </small>
    )

  return (
    <Dialog.Root open={open} onOpenChange={change}>
      <Dialog.Portal>
        <Dialog.Overlay className="store-care-backdrop" />
        <Dialog.Content
          aria-modal="true"
          className="store-care-panel"
          onCloseAutoFocus={event => {
            if (onRestoreFocus()) {
              event.preventDefault()
            }
          }}
        >
          <div className="store-care-heading">
            <span>
              SHENERIO<small>LONDON</small>
            </span>
            <Dialog.Close className="store-modal-close" aria-label="Close Customer Care">
              <X size={20} strokeWidth={1.25} />
            </Dialog.Close>
          </div>
          <div className="store-care-body">
            <Dialog.Title>Customer Care.</Dialog.Title>
            <Dialog.Description>
              {state === 'form' ? 'Tell us a little about your enquiry.' : 'Your connection to the House.'}
            </Dialog.Description>
            {state === 'form' && (
              <form ref={formRef} onSubmit={submit} noValidate>
                <div className="store-care-fields">
                  <div>
                    <label htmlFor="care-name">Full name</label>
                    <input
                      id="care-name"
                      name="name"
                      autoComplete="name"
                      value={form.name}
                      onChange={event => setForm({ ...form, name: event.target.value })}
                      required
                      maxLength={120}
                      {...field('name')}
                    />
                    {error('name')}
                  </div>
                  <div>
                    <label htmlFor="care-country">Country / region</label>
                    <input
                      id="care-country"
                      name="country"
                      value={form.country}
                      autoComplete="country-name"
                      onChange={event => setForm({ ...form, country: event.target.value })}
                      required
                      maxLength={100}
                      placeholder="Enter your country or region"
                      {...field('country')}
                    />
                    {error('country')}
                  </div>
                  <div className="store-care-wide">
                    <label htmlFor="care-contact">Email or telephone</label>
                    <input
                      id="care-contact"
                      name="contact"
                      autoComplete="email"
                      value={form.contact}
                      onChange={event => setForm({ ...form, contact: event.target.value })}
                      required
                      maxLength={254}
                      {...field('contact')}
                    />
                    {error('contact')}
                  </div>
                  <div className="store-care-wide">
                    <label htmlFor="care-message">Enquiry message</label>
                    <textarea
                      id="care-message"
                      name="message"
                      rows={3}
                      value={form.message}
                      onChange={event => setForm({ ...form, message: event.target.value })}
                      required
                      maxLength={2000}
                      {...field('message')}
                    />
                    {error('message')}
                  </div>
                </div>
                {!import.meta.env.VITE_CHAT_ENDPOINT && (
                  <p className="store-care-note">
                    Private demo: continue to a sample conversation. No adviser is connected; nothing is sent or saved.
                  </p>
                )}
                <button className="home-button" type="submit">
                  Continue to Customer Care <span aria-hidden="true">↗</span>
                </button>
                <p className="store-care-note">
                  Used only to answer your enquiry.{' '}
                  <Link to="/privacy-policy" onClick={() => change(false)}>
                    Privacy information
                  </Link>
                  .
                </p>
              </form>
            )}
            {state === 'demo' && <DemoConversation enquiry={form.message} />}
            {state === 'pending' && <p role="status">Checking availability…</p>}
            {state === 'connected' && (
              conversationToken ? <SupportConversation id={conversation} token={conversationToken} /> : <iframe className="store-care-conversation" title="SHENERIO support conversation" src={conversation} />
            )}
            {state === 'offline' && (
              <div className="store-care-offline">
                <p role="status">
                  Customer Care is currently awaiting a support connection. Your enquiry has not been sent or saved.
                </p>
                <Link to="/contact" className="home-button" onClick={() => change(false)}>
                  Contact information <span aria-hidden="true">↗</span>
                </Link>
                <button
                  type="button"
                  className="home-text-link"
                  onClick={() => {
                    setState('form')
                    requestAnimationFrame(() => formRef.current?.querySelector<HTMLInputElement>('input')?.focus())
                  }}
                >
                  Return to enquiry form
                </button>
              </div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
