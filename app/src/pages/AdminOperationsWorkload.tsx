import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { AdminNotice, AdminSkeleton } from '@/components/admin/AdminUI'
import './AdminStoreOperations.css'

const metrics = {
  uncollected:'COD awaiting collection',
  preparing:'Orders awaiting dispatch',
  dispatched:'Orders in transit',
  openReturns:'Open return and cancellation cases',
  approvedRefunds:'Refunds awaiting settlement',
}
type Workload = Record<keyof typeof metrics, number>
export default function AdminOperationsWorkload(){
  const [dataset,setDataset]=useState('production')
  const [data,setData]=useState<Workload>()
  const [error,setError]=useState('')
  useEffect(()=>{
    const abort=new AbortController()
    void api<Workload>('/admin/store-operations/workload?dataset='+dataset,'GET',undefined,{},abort.signal).then(setData).catch(error=>{if(!abort.signal.aborted)setError(error.message)})
    return()=>abort.abort()
  },[dataset])
  return <section className="adm-ops-panel" style={{marginBottom:20}}>
    <header className="adm-ops-heading"><div><h2>Operations workload</h2><p>Current orders and cases that need follow-up.</p></div>
      <label>Workload environment <select value={dataset} onChange={event=>{setDataset(event.target.value);setData(undefined);setError('')}}><option value="production">Production</option><option value="sandbox">Sandbox</option></select></label>
    </header>
    {error?<AdminNotice error>{error}</AdminNotice>:!data?<AdminSkeleton label="Loading operational workload"/>:<dl className="adm-ops-fields">{Object.entries(metrics).map(([key,label])=><div key={key}><dt>{label}</dt><dd><strong>{data[key as keyof Workload]}</strong></dd></div>)}</dl>}
  </section>
}
