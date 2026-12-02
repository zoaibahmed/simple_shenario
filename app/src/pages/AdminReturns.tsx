import { recordDate } from '@/lib/adminRecords'
import { ArrowRight, ClipboardList, PackageCheck } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { api } from '@/lib/api'
import { AdminEmptyState, AdminPagination, AdminNotice, AdminSkeleton, StatusBadge } from '@/components/admin/AdminUI'
import { adminMoney } from '@/components/admin/admin-format'
import { useAuth } from '@/context/AuthContext'
import './AdminStoreOperations.css'

type ReturnCase = {
  _id: string; orderId: string; reference: string; productName: string; type: 'return'|'cancel'; quantity: number;
  status: string; reason: string; updatedAt: string; sandbox: boolean; disposition?: string; refundPence?: number; settlementReference?: string;
}
const next: Record<string,string[]> = { requested:['authorise','decline'], authorised:['receive','decline'], received:['inspect'], inspected:['approveRefund','close'], refund_approved:['recordTestRefund'] }
const labels: Record<string,string> = {
  authorise:'Authorise return', decline:'Decline request', receive:'Confirm receipt', inspect:'Record inspection',
  approveRefund:'Approve refund amount', close:'Close case', recordTestRefund:'Record sandbox settlement',
}
const returnSteps = [
  ['requested','Requested'], ['authorised','Authorised'], ['received','Received'],
  ['inspected','Inspected'], ['refund_approved','Refund approved'], ['sandbox_refund_recorded','Sandbox settlement'],
] as const
type OrderContact = { email?: string; deliveryAddress?: { name?: string }; paymentStatus: string }

export default function AdminReturns() {
  const [dataset,setDataset]=useState('production')
  const [page,setPage]=useState(1)
  const [version,refresh]=useState(0)
  const [results,setResults]=useState<{items:ReturnCase[];total:number}>()
  const [active,setActive]=useState<ReturnCase>()
  const [order,setOrder]=useState<OrderContact>()
  const [orderUnavailable,setOrderUnavailable]=useState(false)
  const [action,setAction]=useState('')
  const [notice,setNotice]=useState('')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const owner=['ADMIN','SUPER_ADMIN'].includes(useAuth().user?.role||'')
  useEffect(()=>{
    const abort=new AbortController()
    void api<{items:ReturnCase[];total:number}>('/admin/returns?'+new URLSearchParams({dataset,page:String(page)}),'GET',undefined,{},abort.signal)
      .then(setResults).catch(error=>{if(!abort.signal.aborted)setError(error.message)})
    return()=>abort.abort()
  },[dataset,page,version])
  const orderId = active?.orderId
  useEffect(() => {
    if (!orderId) return
    const abort = new AbortController()
    void api<OrderContact>('/admin/order-management/'+orderId,'GET',undefined,{},abort.signal)
      .then(setOrder).catch(()=>{if(!abort.signal.aborted)setOrderUnavailable(true)})
    return () => abort.abort()
  },[orderId])
  const availableActions = active
    ? (active.type === 'cancel' ? active.status === 'requested' ? ['close','decline'] : [] : next[active.status] || [])
      .filter(value => value === 'approveRefund' ? owner : value === 'recordTestRefund' ? owner && active.sandbox : true)
    : []
  const currentStep = returnSteps.findIndex(([step]) => step === active?.status)
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if(!active||busy)return
    const data=new FormData(event.currentTarget)
    const money=String(data.get('amount')||'')
    const payload={action,reason:data.get('reason'),...(action==='inspect'?{disposition:data.get('disposition')}:{}),
      ...(action==='approveRefund'?{amountPence:Math.round(Number(money)*100),password:data.get('password')}:{}),
      ...(action==='recordTestRefund'?{reference:data.get('reference'),password:data.get('password')}:{}),
    }
    setBusy(true);setError('');setNotice('')
    try {
      await api('/admin/returns/'+active._id+'/action','POST',payload)
      setNotice('Case updated.');setActive(undefined);setAction('');refresh(value=>value+1)
    } catch(error) {setError((error as Error).message)}
    finally {setBusy(false)}
  }
  return <section className="adm-ops-panel adm-returns-workspace">
    <header className="adm-ops-heading"><div><h2>Customer requests</h2><p>Review requests, confirm receipt and record inspection before deciding the stock disposition or refund amount.</p></div>
      <label>Order environment <select value={dataset} onChange={event=>{setDataset(event.target.value);setPage(1);setResults(undefined);setActive(undefined);setError('')}}><option value="production">Production</option><option value="sandbox">Sandbox</option></select></label>
    </header>
    {error&&<AdminNotice error>{error}</AdminNotice>}{notice&&<AdminNotice>{notice}</AdminNotice>}
    {!results ? !error&&<AdminSkeleton label="Loading requests"/> : !results.items.length ? <AdminEmptyState icon={ClipboardList} title={dataset==='sandbox'?'No sandbox requests':'No production requests'} description="New return and cancellation requests will appear here." /> : <div className="adm-table-scroll" role="region" aria-label="Return and cancellation requests" tabIndex={0}>
      <table className="adm-data-table"><thead><tr>{['Order','Item','Request','Status','Updated','Actions'].map(label=><th key={label}>{label}</th>)}</tr></thead><tbody>
        {results.items.map(item=><tr key={item._id}><td>{item.reference}</td><td>{item.productName ? item.quantity+' × '+item.productName:'Entire order'}</td><td>{item.type==='cancel'?'Cancellation':'Return'}</td><td><StatusBadge value={item.status}/></td><td>{recordDate(item.updatedAt)}</td><td><button className="adm-button" aria-expanded={active?._id === item._id} onClick={()=>{
          if(active?._id === item._id){document.getElementById('return-case-detail')?.focus();return}
          setActive(item);setOrder(undefined);setOrderUnavailable(false);setAction('');setError('');setNotice('');
          requestAnimationFrame(()=>document.getElementById('return-case-detail')?.focus())
        }}>Review <ArrowRight size={15} aria-hidden="true" /></button></td></tr>)}
      </tbody></table>
    </div>}
    {results&&<AdminPagination page={page} total={results.total} onPage={value=>{setPage(value);setActive(undefined);setResults(undefined)}}/>}
    {active&&<section className="adm-ops-confirm adm-return-case" id="return-case-detail" tabIndex={-1} aria-labelledby="return-case-title">
      <header><div><h3 id="return-case-title"><PackageCheck size={18} aria-hidden="true" /> {active.reference} · {active.type==='cancel'?'Cancellation':'Return'}</h3><p>{active.sandbox?'Sandbox case':'Production case'}</p></div><StatusBadge value={active.status}/></header>
      {active.type==='return' && currentStep>=0 && <ol className="adm-return-steps" aria-label="Return progress">
        {returnSteps.filter(([step])=>active.sandbox || step!=='sandbox_refund_recorded').map(([step,label],index)=><li key={step} data-complete={index<currentStep} aria-current={index===currentStep?'step':undefined}>{label}</li>)}
      </ol>}
      <dl className="adm-return-facts">
        <div><dt>Customer</dt><dd>{order?.deliveryAddress?.name || order?.email || (orderUnavailable?'Customer details unavailable':'Loading customer details…')}</dd></div>
        <div><dt>Affected item</dt><dd>{active.productName ? active.quantity+' × '+active.productName : 'Entire order'}</dd></div>
        <div><dt>Request reason</dt><dd>{active.reason || 'No reason supplied'}</dd></div>
        <div><dt>Inspection</dt><dd>{active.disposition ? active.disposition.replaceAll('_',' ') : 'No outcome recorded'}</dd></div>
        <div><dt>Refund</dt><dd>{active.refundPence !== undefined ? adminMoney(active.refundPence) + ' approved' : order && ['paid','sandbox_confirmed','sandbox_collected'].includes(order.paymentStatus) ? 'Subject to review and remaining balance' : order ? 'Requires confirmed payment' : 'No amount approved'}</dd></div>
        <div><dt>Settlement</dt><dd>{active.settlementReference ? 'Sandbox · '+active.settlementReference : 'No settlement recorded'}</dd></div>
      </dl>
      {active.status==='refund_approved'&&!active.sandbox&&<p>Awaiting verified settlement through the authorised payment provider.</p>}
      {availableActions.length > 0 && <form className="adm-ops-action" onSubmit={submit} key={active._id}>
        <div><h4>Next permitted action</h4><div className="adm-return-actions" role="group" aria-label="Next action">
          {availableActions.map(value=><button type="button" className={action===value?'adm-button-primary':'adm-button'} aria-pressed={action===value} key={value} disabled={busy} onClick={()=>setAction(value)}>{labels[value]}</button>)}
        </div></div>
        {action==='close'&&active.type==='cancel'&&<p>Cancel the eligible order from Orders first, then close this request.</p>}
        {action==='inspect'&&<label>Stock disposition<select name="disposition"><option value="quarantine">Quarantine pending review</option><option value="damaged">Damaged or unsellable</option><option value="sellable">Inspected and approved for resale</option></select></label>}
        {action==='approveRefund'&&<label>Refund amount (GBP)<input name="amount" type="number" min="0.01" step="0.01" required/></label>}
        {action==='recordTestRefund'&&<label>Sandbox settlement reference<input name="reference" required maxLength={120}/></label>}
        {['approveRefund','recordTestRefund'].includes(action)&&<label>Current password<input type="password" name="password" autoComplete="current-password" required/></label>}
        {action&&<><label>Reason for this action<input name="reason" required maxLength={500}/></label><button className="adm-button-primary" disabled={busy}>{busy?'Saving…':labels[action]}</button></>}
      </form>}
    </section>}
  </section>
}
