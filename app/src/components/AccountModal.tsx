import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import './StoreDialogs.css'

export default function AccountModal({ open,onClose }:{open:boolean;onClose:()=>void}) {
  const launcher=useRef<HTMLElement|null>(null)
  useEffect(()=>{const leave=()=>onClose();window.addEventListener('hashchange',leave);return()=>window.removeEventListener('hashchange',leave)},[onClose])
  let accountURL=''
  try{const url=new URL(import.meta.env.VITE_ACCOUNT_URL ?? '');if(url.protocol==='https:')accountURL=url.href}catch{/* A merchant account provider has not been supplied. */}
  return <Dialog.Root open={open} onOpenChange={next=>{if(!next)onClose()}}><Dialog.Portal><Dialog.Overlay className="store-flow-backdrop" /><Dialog.Content aria-modal="true" className="store-account-panel" onOpenAutoFocus={()=>{launcher.current=document.activeElement as HTMLElement}} onCloseAutoFocus={event=>{event.preventDefault();if(launcher.current?.isConnected)launcher.current.focus({preventScroll:true})}}><Dialog.Close className="store-flow-close" aria-label="Close account"><X size={20} strokeWidth={1.2} /></Dialog.Close><p className="store-flow-kicker">SHENERIO / Your account</p><Dialog.Title>A connection<br />to the House.</Dialog.Title><Dialog.Description>{accountURL?'Continue to the connected merchant account service.':'Sign in to manage your profile and view your order history.'}</Dialog.Description>{accountURL?<a className="store-flow-button" href={accountURL}>Continue to account <span aria-hidden="true">↗</span></a>:<Link className="store-flow-button" to="/account" onClick={onClose}>Sign in or create an account <span aria-hidden="true">↗</span></Link>}<Link className="store-flow-link" to="/contact" onClick={onClose}>Customer-service information</Link></Dialog.Content></Dialog.Portal></Dialog.Root>
}
