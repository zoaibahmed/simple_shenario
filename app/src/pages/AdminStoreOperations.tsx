import { recordDate } from '@/lib/adminRecords'
import { useEffect, useState, type FormEvent } from 'react'
import { Boxes, Building2, ChevronDown, CreditCard, FileText, Globe2, Landmark, LockKeyhole, Mail, Plus, ReceiptText, ShoppingBag, Truck } from 'lucide-react'
import { api } from '@/lib/api'
import { AdminNotice, AdminSkeleton, StatusBadge } from '@/components/admin/AdminUI'
import './AdminStoreOperations.css'

type Field = {
  key: string
  label: string
  kind?: 'check' | 'money' | 'optional-money' | 'count' | 'optional-count' | 'percent' | 'text-area' | 'markets' | 'prefixes' | 'choices'
  options?: [string, string][]
}
type Values = Record<string, unknown>
type Setting = { value: Values; revision: number; updatedAt?: string; mailConfigured?: boolean }
type Row = { id: string } & Values

const marketOptions: [string, string][] = [['GB', 'United Kingdom'], ['BD', 'Bangladesh']]
const eventOptions: [string, string][] = [
  ['placed', 'Order placed'], ['paymentConfirmed', 'Payment confirmed'], ['dispatched', 'Order dispatched'],
  ['delivered', 'Order delivered'], ['cancelled', 'Order cancelled'], ['refundCompleted', 'Refund completed'],
]
const sections = [
  { id: 'business', title: 'Store information', icon: Building2, copy: 'Keep the business details and working policy drafts together. The drafts stay private.' },
  { id: 'delivery', title: 'Shipping & delivery', icon: Truck, copy: 'Enable destinations, enter agreed rates and set up the couriers your team can assign to orders.' },
  { id: 'payment', title: 'Payment methods', icon: CreditCard, copy: 'Control development card and Cash on Delivery options. Live card, live COD and bank transfers require separate approval and activation.' },
  { id: 'checkout', title: 'Checkout', icon: ShoppingBag, copy: 'Choose which fields and options customers see at checkout. Choose whether shoppers can use an account or check out as guests.' },
  { id: 'inventory', title: 'Inventory & dispatch', icon: Boxes, copy: 'Set a store-wide stock alert and add fulfilment locations for the countries they serve.' },
  { id: 'tax', title: 'Taxes & pricing', icon: ReceiptText, copy: 'Save the treatment approved by your adviser. Checkout uses GBP and live tax calculation is inactive.' },
  { id: 'returns', title: 'Returns policy', icon: FileText, copy: 'Keep the policy and handling instructions ready for review. Manage individual cases from Returns & refunds.' },
  { id: 'notifications', title: 'Notifications', icon: Mail, copy: 'Record the order emails you want to send. Choose the updates customers should receive from your approved order sender.' },
] as const
type Section = typeof sections[number]['id']

const details: Record<Section, Field[]> = {
  business: [{ key:'legalName',label:'Registered business name' }, { key:'address',label:'Business address',kind:'text-area' }, { key:'supportEmail',label:'Customer support email' }, { key:'termsDraft',label:'Terms draft',kind:'text-area' }, { key:'privacyDraft',label:'Privacy policy draft',kind:'text-area' }],
  delivery: [{ key:'countries',label:'Enabled delivery destinations',kind:'markets' }],
  payment: [{ key:'sandboxCard',label:'Allow sandbox card tests',kind:'check' }, { key:'codEnabled',label:'Allow sandbox Cash on Delivery',kind:'check' }, { key:'countries',label:'Countries eligible for COD',kind:'markets' }, { key:'fee',label:'COD fee (GBP)',kind:'money' }, { key:'minimum',label:'Minimum order value (GBP)',kind:'money' }, { key:'maximum',label:'Maximum order value (GBP, optional)',kind:'optional-money' }, { key:'defaultMethod',label:'Default payment choice',options:[['card','Sandbox card'],['cod','Cash on Delivery']] }, { key:'displayFirst',label:'First payment option shown',options:[['card','Sandbox card'],['cod','Cash on Delivery']] }, { key:'bankInstructions',label:'Private bank transfer instructions draft',kind:'text-area' }],
  checkout: [{key:'accountCheckout',label:'Allow checkout with a customer account',kind:'check'},{key:'guestCheckout',label:'Allow guest checkout',kind:'check'},{key:'requireTerms',label:'Require agreement to the published terms',kind:'check'},{ key:'requirePhone',label:'Require a contact telephone number',kind:'check' }, { key:'orderNotes',label:'Allow a short order note',kind:'check' }, { key:'discounts',label:'Allow eligible discount codes',kind:'check' }, { key:'separateBilling',label:'Allow a separate billing address',kind:'check' }],
  inventory: [{ key:'lowStock',label:'Flag products at or below this available quantity',kind:'count' }],
  tax: [{key:'vatStatus',label:'UK VAT registration',options:[['unconfirmed','Awaiting confirmation'],['registered','Registered'],['not_registered','Not registered']]}, {key:'prices',label:'Price display',options:[['unconfirmed','Awaiting confirmation'],['inclusive','Tax included'],['exclusive','Tax added separately']]}, {key:'gbRateBasisPoints',label:'Adviser-confirmed UK rate (%, optional)',kind:'percent'}, {key:'shippingTax',label:'Tax on delivery',options:[['unconfirmed','Awaiting confirmation'],['taxable','Taxable'],['not_taxable','Not taxable']]}, {key:'duties',label:'Import duties and responsibility',kind:'text-area'}, {key:'invoiceDetails',label:'Invoice details',kind:'text-area'}],
  returns: [{ key:'policyDraft',label:'Returns and cancellation policy draft',kind:'text-area' }, { key:'instructions',label:'Staff handling instructions',kind:'text-area' }, { key:'approvalReference',label:'Review or approval reference' }],
  notifications: [{ key:'events',label:'Order email events',kind:'choices',options:eventOptions }, { key:'replyTo',label:'Customer reply-to email' }],
}
const services: Field[] = [
  {key:'name',label:'Delivery service'}, {key:'country',label:'Destination',options:marketOptions}, {key:'active',label:'Service available',kind:'check'},
  {key:'estimate',label:'Approved delivery estimate'}, {key:'rate',label:'Delivery charge (GBP)',kind:'money'}, {key:'fee',label:'Additional fee (GBP)',kind:'money'},
  {key:'min',label:'Minimum basket (GBP)',kind:'money'}, {key:'max',label:'Maximum basket (GBP, optional)',kind:'optional-money'},
  {key:'minGrams',label:'Minimum package weight (grams, optional)',kind:'optional-count'}, {key:'maxGrams',label:'Maximum package weight (grams, optional)',kind:'optional-count'}, {key:'freeOver',label:'Free delivery on orders over (GBP, optional)',kind:'optional-money'}, {key:'prefixes',label:'Postcode prefixes, separated by commas (optional)',kind:'prefixes'},
]
const couriers: Field[] = [
  {key:'name',label:'Courier name'}, {key:'service',label:'Courier service'}, {key:'countries',label:'Destinations served',kind:'markets'},
  {key:'trackingTemplate',label:'HTTPS tracking link with {tracking}'}, {key:'instructions',label:'Dispatch instructions',kind:'text-area'}, {key:'active',label:'Courier available',kind:'check'},
]
const locations: Field[] = [
  {key:'name',label:'Dispatch location'}, {key:'countries',label:'Destinations served',kind:'markets'}, {key:'active',label:'Location available',kind:'check'},
]

function Control({ field, value, update }: { field: Field; value: unknown; update: (value: unknown) => void }) {
  const { kind, label, options } = field
  if (kind === 'check') return <label className="adm-ops-check"><input type="checkbox" checked={Boolean(value)} onChange={event => update(event.target.checked)}/>{label}</label>
  if (kind === 'markets' || kind === 'choices') {
    const selected = Array.isArray(value) ? value as string[] : []
    return <fieldset className="adm-ops-choice"><legend>{label}</legend>{(options || marketOptions).map(([key, name]) =>
      <label key={key}><input type="checkbox" checked={selected.includes(key)} onChange={event => update(event.target.checked ? [...selected,key] : selected.filter(item => item !== key))}/>{name}</label>
    )}</fieldset>
  }
  if (options) return <label>{label}<select value={String(value ?? '')} onChange={event => update(event.target.value)}>{options.map(([key,name]) => <option key={key} value={key}>{name}</option>)}</select></label>
  if (kind === 'text-area') return <label>{label}<textarea rows={4} value={String(value ?? '')} onChange={event => update(event.target.value)}/></label>
  if (kind === 'prefixes') return <label>{label}<input defaultValue={Array.isArray(value) ? value.join(', ') : ''} onChange={event => update(event.target.value.split(',').map(item => item.trim()).filter(Boolean))}/></label>
  const pounds = kind === 'money' || kind === 'optional-money' || kind === 'percent'
  const numeric = !!pounds || kind === 'count' || kind === 'optional-count'
  return <label>{label}<input type={numeric?'number':'text'} min={numeric?0:undefined} step={pounds?'0.01':undefined}
    value={value === null || value === undefined ? '' : pounds ? Number(value) / 100 : String(value)}
    onChange={event => {
      const raw=event.target.value
      update(numeric ? raw === '' ? null : pounds ? Math.round(Number(raw)*100) : Number(raw) : raw)
    }}/></label>
}

function Rows({ heading, singular, values, fields, initial, update }: { heading:string;singular:string;values:unknown;fields:Field[];initial:Values;update:(rows:Row[])=>void }) {
  const rows = (values || []) as Row[]
  return <section className="adm-ops-rows"><div className="adm-module-header"><h3>{heading} <small>{rows.length}</small></h3><button className="adm-button" type="button" onClick={() => update([...rows, { id:crypto.randomUUID(), ...initial }])}><Plus size={15}/>Add {singular}</button></div>
    {!rows.length && <p className="adm-ops-empty">No {heading.toLowerCase()} added.</p>}
    {rows.map((row, index) => <details key={row.id} ref={element=>{if(element&&!row.name)element.open=true}}>
      <summary><span className="adm-ops-row-name">{String(row.name || ('New ' + singular))}</span><StatusBadge value={row.active?'enabled':'disabled'}/><ChevronDown size={16} /></summary>
      <div className="adm-ops-fields">{fields.map(field => <Control key={field.key} value={row[field.key]} field={field} update={next => update(rows.map((item,i) => i === index ? { ...item, [field.key]: next } : item))}/>)}</div>
      <button type="button" className="adm-button-danger" onClick={() => update(rows.filter(item => item.id !== row.id))}>Remove {singular}</button>
    </details>)}
  </section>
}

function DeliveryCountries({ draft, update }: { draft: Values; update: (key: string, value: unknown) => void }) {
  const countries = Array.isArray(draft.countries) ? draft.countries as string[] : []
  const services = (draft.services || []) as Row[]
  return <section className="adm-setting-group" aria-labelledby="delivery-country-title">
    <h3 id="delivery-country-title">Delivery countries</h3>
    <div className="adm-country-cards">{marketOptions.map(([id, name]) => {
      const enabled = countries.includes(id)
      const count = services.filter(row => row.country === id && row.active && row.name && typeof row.rate === 'number').length
      return <article key={id} className="adm-country-card">
        <div><Globe2 size={19} aria-hidden="true" /><h4>{name}</h4><StatusBadge value={!enabled ? 'disabled' : count ? 'enabled' : 'configuration_incomplete'} /></div>
        <p>{!enabled
          ? 'Available as a country preference. Delivery checkout is disabled once these settings take effect.'
          : count ? count + (count === 1 ? ' active service' : ' active services') : 'Add an approved, priced shipping service before customers can choose delivery.'}</p>
        <label><input type="checkbox" checked={enabled} onChange={event => update('countries', event.target.checked ? [...countries,id] : countries.filter(value=>value!==id))} /> Enable {name} delivery</label>
      </article>
    })}</div>
  </section>
}

function FreeShippingRules({ draft }: { draft: Values }) {
  const rules = ((draft.services || []) as Row[]).filter(row => row.active && row.name && typeof row.freeOver === 'number' && typeof row.rate === 'number')
  return <section className="adm-setting-group adm-free-shipping"><h3>Free shipping rules</h3>
    <p>Set the threshold in a shipping service. It applies to orders over that amount and uses the merchandise subtotal.</p>
    {rules.length > 0 && <dl>{rules.map(row=><div key={row.id}><dt>{String(row.name)}</dt><dd>Over £{(Number(row.freeOver)/100).toFixed(2)}</dd></div>)}</dl>}
  </section>
}

function PaymentMethods({ draft, update }: { draft: Values; update: (key: string, value: unknown) => void }) {
  const fields = details.payment
  const control = (key: string) => <Control key={key} field={fields.find(field=>field.key===key)!} value={draft[key]} update={value=>update(key,value)} />
  const countries = marketOptions.filter(([id])=>Array.isArray(draft.countries) && draft.countries.includes(id)).map(([,name])=>name)
  return <>
    <div className="adm-payment-methods">
      <article><header><CreditCard size={20}/><h3>Credit / debit card</h3><StatusBadge value={draft.sandboxCard ? 'sandbox_available' : 'disabled'} /></header>
        <p>GBP · Available in sandbox where checkout has an eligible delivery service. Live card payments await a verified merchant integration.</p>{control('sandboxCard')}
      </article>
      <article><header><Truck size={20}/><h3>Cash on Delivery</h3><StatusBadge value={draft.codEnabled ? countries.length ? 'sandbox_available' : 'configuration_incomplete' : 'disabled'} /></header>
        <p>GBP · {countries.length ? countries.join(', ') : 'No eligible countries chosen'}. Orders remain unpaid until collection is recorded.</p>{control('codEnabled')}
        <details open={draft.codEnabled ? true : undefined}><summary>Countries, fees and order limits</summary><div className="adm-ops-fields">{['countries','fee','minimum','maximum'].map(control)}</div></details>
      </article>
      <article><header><Landmark size={20}/><h3>Bank transfer</h3><StatusBadge value="awaiting_integration" /></header>
        <p>GBP · Customer-facing instructions and reconciliation are inactive.</p>
        <details><summary>Private instructions</summary><div className="adm-ops-fields">{control('bankInstructions')}</div></details>
      </article>
    </div>
    <section className="adm-setting-group"><h3>Checkout presentation</h3><div className="adm-ops-fields">{['defaultMethod','displayFirst'].map(control)}</div></section>
  </>
}

export default function AdminStoreOperations({ initial = 'business', standalone = false }: { initial?:Section; standalone?: boolean }) {
  const [section,setSection] = useState<Section>(initial)
  const active = sections.find(item=>item.id===section)!
  return <div className="adm-store-settings">
    {!standalone && <nav className="adm-ops-nav" aria-label="Store settings sections">{sections.map(item => <button key={item.id} type="button" aria-pressed={section===item.id} onClick={()=>setSection(item.id)}><item.icon size={17}/>{item.title}</button>)}</nav>}
    <SettingForm key={section} section={section} title={active.title} copy={active.copy}/>
    {standalone && section === 'delivery' && <SettingForm section="inventory" title="Dispatch locations" copy="Maintain the locations staff can assign to deliveries. Location changes are saved separately." locationsOnly />}
  </div>
}

function SettingForm({section,title,copy,locationsOnly=false}:{ section:Section; title:string; copy:string; locationsOnly?:boolean }) {
  const [record,setRecord] = useState<Setting>()
  const [draft,setDraft] = useState<Values>({})
  const [error,setError] = useState('')
  const [message,setMessage] = useState('')
  const [busy,setBusy] = useState(false)
  const [attempt,setAttempt] = useState(0)
  const path = '/admin/store-operations/settings/'+section
  useEffect(() => {
    const abort = new AbortController()
    void api<Setting>(path,'GET',undefined,{},abort.signal).then(value=>{setRecord(value);setDraft(value.value)}).catch(error=>{if(!abort.signal.aborted)setError(error.message)})
    return () => abort.abort()
  },[path,attempt])
  function update(key:string,value:unknown) { setDraft(current=>({...current,[key]:value}));setMessage('') }
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if(!record||busy)return
    const form = event.currentTarget
    const data = new FormData(form)
    setBusy(true);setError('');setMessage('')
    try {
      const result=await api<Setting>(path,'PUT',{value:draft,revision:record.revision,reason:data.get('reason'),password:data.get('password')})
      setRecord({...result,mailConfigured:record.mailConfigured});setDraft(result.value);form.reset();setMessage('Settings saved.')
    } catch (error) {setError((error as Error).message)}
    finally {setBusy(false)}
  }
  return <section className="adm-ops-panel">
    <header className="adm-ops-heading"><div><h2>{title}</h2><p>{copy}</p></div>{record&&<span>{record.updatedAt?'Updated '+recordDate(record.updatedAt,true):'Default settings'}</span>}</header>
    {error&&<AdminNotice error>{error} <button className="adm-text-button" onClick={()=>{setError('');setRecord(undefined);setAttempt(value=>value+1)}}>Reload saved settings</button></AdminNotice>}
    {message&&<AdminNotice>{message}</AdminNotice>}
    {section==='notifications'&&record&&<p className="adm-field-help">{record.mailConfigured?'The order sender is configured. Only selected, eligible production events are sent.':'Order email delivery is inactive.'}</p>}
    {!record ? !error&&<AdminSkeleton label="Loading store settings"/> : <form onSubmit={submit}>
      <fieldset disabled={busy} className="adm-ops-form">
        {section === 'delivery' ? <DeliveryCountries draft={draft} update={update} /> : section === 'payment' ? <PaymentMethods draft={draft} update={update} /> : !locationsOnly && <div className="adm-ops-fields">{details[section].map(field=><Control key={field.key} field={field} value={draft[field.key]} update={value=>update(field.key,value)}/>)}</div>}
        {section==='delivery'&&<>
          <Rows heading="Shipping services" singular="service" values={draft.services} fields={services} initial={{name:'',country:'GB',active:false,estimate:'',rate:null,fee:0,min:0,max:null,freeOver:null,prefixes:[]}} update={value=>update('services',value)}/>
          <FreeShippingRules draft={draft} />
          <Rows heading="Couriers" singular="courier" values={draft.couriers} fields={couriers} initial={{name:'',service:'',countries:[],trackingTemplate:'',instructions:'',active:false}} update={value=>update('couriers',value)}/>
        </>}
        {section==='inventory'&&<Rows heading="Dispatch locations" singular="location" values={draft.locations} fields={locations} initial={{name:'',countries:[],active:false}} update={value=>update('locations',value)}/>}
        <section className="adm-ops-confirm"><h3><LockKeyhole size={16} aria-hidden="true" /> Save with owner confirmation</h3>{section==='delivery'&&<p>Saving these settings replaces the old delivery list at checkout. Any country without an active service is blocked.</p>}
          <div className="adm-ops-fields"><label>Reason for change<input name="reason" required maxLength={500}/></label><label>Current password<input type="password" name="password" autoComplete="current-password" required/></label></div>
          <button className="adm-button-primary" disabled={busy}>{busy?'Saving…':locationsOnly?'Save dispatch locations':'Save settings'}</button>
        </section>
      </fieldset>
    </form>}
    {record&&record.revision>0&&(section==='business'||section==='returns')&&<PolicyPublication
      key={record.revision}
      revision={record.revision}
      modified={JSON.stringify(draft)!==JSON.stringify(record.value)}
      choices={section==='business'?[['terms','Terms and conditions'],['privacy','Privacy policy']]:[['returns','Returns policy']]}
    />}
  </section>
}

function PolicyPublication({revision,modified,choices}:{revision:number;modified:boolean;choices:[string,string][]}) {
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [message,setMessage]=useState('')
  async function publish(event:FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(busy||modified)return
    const form=event.currentTarget
    const values=new FormData(form)
    setBusy(true);setError('');setMessage('')
    try{
      await api('/admin/store-policies/'+values.get('topic')+'/publish','POST',{
        revision,password:values.get('password'),reason:values.get('reason'),approvalReference:values.get('approvalReference'),
      })
      form.reset();setMessage('Reviewed policy published.')
    }catch(error){setError((error as Error).message)}
    finally{setBusy(false)}
  }
  return <details className="adm-ops-confirm"><summary>Publish a reviewed policy</summary>
    <p>Publishing replaces the public policy on the storefront. Save your draft first and enter the reference for the completed legal review.</p>
    {message&&<AdminNotice>{message}</AdminNotice>}{error&&<AdminNotice error>{error}</AdminNotice>}
    <form onSubmit={publish}><fieldset className="adm-ops-fields" disabled={busy||modified}>
      <label>Policy<select name="topic">{choices.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
      <label>Legal review reference<input name="approvalReference" required maxLength={160}/></label>
      <label>Reason for publication<input name="reason" required maxLength={500}/></label>
      <label>Current password<input name="password" required type="password" autoComplete="current-password"/></label>
      <button className="adm-button-primary">Publish reviewed policy</button>
    </fieldset></form>
  </details>
}
