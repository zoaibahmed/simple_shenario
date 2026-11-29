import type { ReactNode } from 'react';
import { Check, Info, AlertCircle, X } from 'lucide-react';
import { Toaster } from 'sonner';
import './Feedback.css';

export function Feedback({title,children,tone='info',onDismiss,action,className='',id}:{title:string;children?:ReactNode;tone?:'success'|'error'|'info';onDismiss?:()=>void;action?:ReactNode;className?:string;id?:string}){
  const Icon=tone==='success'?Check:tone==='error'?AlertCircle:Info;
  return <div id={id} role={tone==='error'?'alert':'status'} className={`store-feedback store-feedback--${tone} ${className}`}>
    <span className="store-feedback-icon"><Icon size={17} strokeWidth={1.5} aria-hidden="true"/></span>
    <div className="store-feedback-copy"><strong>{title}</strong>{children && <div>{children}</div>}{action && <div className="store-feedback-action">{action}</div>}</div>
    {onDismiss && <button type="button" className="store-feedback-dismiss" aria-label="Dismiss message" onClick={onDismiss}><X size={16}/></button>}
  </div>;
}
export function StoreNotifications(){
  return <Toaster theme="light" position="bottom-left" closeButton visibleToasts={2} duration={5500} gap={12} offset={24} mobileOffset={16} toastOptions={{className:'store-toast'}} icons={{success:<Check size={18} strokeWidth={1.5}/>,error:<AlertCircle size={18} strokeWidth={1.5}/>,info:<Info size={18} strokeWidth={1.5}/>}}/>;
}
