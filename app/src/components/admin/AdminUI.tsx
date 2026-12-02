import type {ReactNode} from 'react';
import {ArrowLeft,ArrowRight,Inbox,AlertCircle,CheckCircle2} from 'lucide-react';
export function StatusBadge({value}:{value?:string}){
  const labels:Record<string,string>={sandbox_confirmed:'Test confirmed',sandbox_collected:'Test collected',pending:'Awaiting payment',unpaid:'Unpaid',paid:'Paid',processing:'In progress',fulfilled:'Fulfilled',cancelled:'Cancelled',approved:'Published',draft:'Draft',published:'Published',new:'New',resolved:'Resolved',rejected:'Rejected',failed:'Failed',subscribed:'Subscribed',CASH_ON_DELIVERY:'Cash on delivery',sandbox:'Sandbox card',enabled:'Enabled',disabled:'Disabled',configuration_incomplete:'Configuration incomplete',sandbox_available:'Sandbox available',awaiting_integration:'Awaiting integration',refund_approved:'Refund approved',sandbox_refund_recorded:'Sandbox settlement recorded',unfulfilled:'Unfulfilled',declined:'Declined',closed:'Closed',requested:'Requested',authorised:'Authorised',received:'Received',inspected:'Inspected',dispatched:'Dispatched',delivered:'Delivered',refunded:'Refunded'};
  const tone=['paid','fulfilled','approved','published','resolved','subscribed','enabled','delivered'].includes(value||'')?'positive':['failed','rejected'].includes(value||'')?'negative':['pending','unpaid','new','configuration_incomplete','requested'].includes(value||'')?'attention':'neutral';
  return <span className={`adm-badge adm-badge--${tone}`}><i aria-hidden="true"/>{labels[value||'']||value?.replaceAll('_',' ')||'Not recorded'}</span>;
}
export function AdminEmptyState({title,description,action,icon:Icon=Inbox}:{title:string;description:string;action?:ReactNode;icon?:typeof Inbox}){
  return <div className="adm-empty-state"><span className="adm-empty-icon"><Icon size={27} strokeWidth={1.3}/></span><h3>{title}</h3><p>{description}</p>{action&&<div>{action}</div>}</div>;
}
export function AdminSkeleton({label='Loading records'}:{label?:string}){return <div className="adm-loading" role="status" aria-label={label}><span>{label}…</span>{[1,2,3,4].map(n=><div className="adm-skeleton-row" key={n}><i/><i/><i/></div>)}</div>;}
export function AdminNotice({error,children}:{error?:boolean;children:ReactNode}){const Icon=error?AlertCircle:CheckCircle2;return <div className={`adm-notice ${error?'adm-notice--error':''}`} role={error?'alert':'status'}><Icon size={18}/><span>{children}</span></div>;}
export function AdminPagination({page,total,limit=25,onPage}:{page:number;total:number;limit?:number;onPage:(page:number)=>void}){
  if(total<=limit)return total>0?<p className="adm-record-count">{total} {total===1?'record':'records'}</p>:null;
  return <div className="adm-pagination"><span>Showing {(page-1)*limit+1}–{Math.min(page*limit,total)} of {total}</span><div><button disabled={page<=1} onClick={()=>onPage(page-1)} aria-label="Previous page"><ArrowLeft size={16}/>Previous</button><span>Page {page} of {Math.ceil(total/limit)}</span><button disabled={page*limit>=total} onClick={()=>onPage(page+1)} aria-label="Next page">Next<ArrowRight size={16}/></button></div></div>;
}
