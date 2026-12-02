import {useEffect, useRef, useState, type FormEvent} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {ArrowDownLeft, ArrowUpRight, Boxes, History, Package, Plus, Search, Trash2, X} from 'lucide-react';
import {api} from '@/lib/api';
import {useAdminConfirm} from './useAdminConfirm';
import {recordDate} from '@/lib/adminRecords';
import type {EditableProduct} from '@/pages/AdminProductEditor';
import {AdminEmptyState, AdminNotice, AdminPagination, AdminSkeleton, StatusBadge} from './AdminUI';

type Movement = {units?:number;fromLocation?:string;toLocation?:string;batch?:string;expiry?:string;supplier?:string;reservedDelta?:number;delta: number; reason?: string; createdAt: string; actorName?: string};
type Props = {locations:{id:string;name:string}[] | null;lowStockThreshold:number;inventory: boolean; products: EditableProduct[]; total: number; page: number; loading: boolean; busy: boolean; query: string; sort: string; status: string; stock: string; onQuery: (value: string) => void; onSort: (value: string) => void; onStatus: (value: string) => void; onStock: (value: string) => void; onPage: (value: number) => void; onAdd: () => void; onEdit: (product: EditableProduct) => void; onDelete: (product: EditableProduct) => void; onRefresh: () => void};
export default function AdminProductCatalog(props: Props) {
  const {confirm,dialog}=useAdminConfirm();
  const [selected, setSelected] = useState<EditableProduct | null>(null), [mode, setMode] = useState<'adjust' | 'history' | 'transfer'>('adjust'), [direction, setDirection] = useState(1), [quantity, setQuantity] = useState(''), [reason, setReason] = useState('');
  const [movementKind,setMovementKind]=useState('correction');
  const [error, setError] = useState(''), [message, setMessage] = useState(''), [saving, setSaving] = useState(false), [historyLoading, setHistoryLoading] = useState(false), [movements, setMovements] = useState<Movement[]>([]);
  const trigger = useRef<HTMLElement | null>(null), amount = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!selected || mode !== 'history') return;
    const controller = new AbortController();
    void api<Movement[]>('/admin/inventory-history/' + selected._id, 'GET', undefined, {}, controller.signal).then(result => setMovements(result)).catch(error => {if (!controller.signal.aborted) setError(error.message);}).finally(() => {if (!controller.signal.aborted) setHistoryLoading(false);});
    return () => controller.abort();
  }, [selected, mode]);
  function open(product: EditableProduct, next: 'adjust' | 'history' | 'transfer') {trigger.current = document.activeElement as HTMLElement;setMode(next);setSelected(product);setQuantity('');setReason('');setDirection(1);setMovementKind('correction');setError('');setHistoryLoading(next === 'history');}
  async function adjust(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();if (!selected || saving) return;
    const count = Number(quantity);
    if (!/^\d+$/.test(quantity) || !Number.isSafeInteger(count) || count < 1 || count > 100000000) {setError('Enter a whole number of units greater than zero.');amount.current?.focus();return;}
    if (!reason.trim()) {setError('Add a reason for this stock adjustment.');return;}
    const projectedStock = selected.stock + direction * count;
    if (projectedStock < (selected.reserved || 0)) {setError('This would reduce stock below the units reserved for orders.');return;}
    const allocated = Object.values(selected.stockByLocation || {}).reduce((sum,value)=>sum + value,0);
    if (projectedStock < allocated) {setError('Move units out of their locations before reducing stock below the allocated quantity.');return;}
    const fields=new FormData(event.currentTarget);
    const metadata={kind:movementKind,batch:String(fields.get('batch')||''),expiry:String(fields.get('expiry')||''),supplier:String(fields.get('supplier')||'')};
    if (!await confirm({title:'Confirm stock adjustment',description:`${selected.name} will change from ${selected.stock} to ${projectedStock} units on hand. ${selected.reserved || 0} reserved units stay allocated to orders. Reason: ${reason.trim()}`,confirmLabel:'Confirm adjustment',destructive:direction===-1})) return;
    setSaving(true);setError('');
    try {await api('/admin/products/' + selected._id + '/stock', 'POST', {delta: direction * count, reason: reason.trim(),metadata});setSelected(null);setMessage('Stock adjusted.');props.onRefresh();}
    catch (error) {setError((error as Error).message);}finally {setSaving(false);}
  }
  const filtered = !!(props.query || props.status || props.stock), projected = selected ? selected.stock + direction * Number(quantity || 0) : 0;
  return <div className="adm-catalog-workspace">{dialog}<div className="adm-module-header"><p>{props.inventory ? 'Review available units, make a recorded adjustment and inspect movement history.' : 'Manage product details, photographs, pricing and visibility in one place.'}</p><button className="adm-button-primary" onClick={props.onAdd}><Plus size={16}/>Add product</button>{props.inventory&&<button className="adm-button" type="button" onClick={async()=>{try{await exportInventory();}catch(error){setMessage((error as Error).message)}}}>Export inventory CSV</button>}</div>{message && <AdminNotice>{message}</AdminNotice>}
    <div className="adm-record-surface"><div className="adm-record-toolbar"><label className="adm-record-search"><Search size={17}/><input aria-label="Search products" placeholder="Search product name or SKU…" value={props.query} onChange={event => props.onQuery(event.target.value)}/></label><select aria-label="Filter products by publication" value={props.status} onChange={event => props.onStatus(event.target.value)}><option value="">All visibility</option><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option></select><select aria-label="Filter products by stock" value={props.stock} onChange={event => props.onStock(event.target.value)}><option value="">All stock</option><option value="in_stock">In stock</option><option value="low">Low stock</option><option value="out_of_stock">Out of stock</option></select><select aria-label="Sort products" value={props.sort} onChange={event => props.onSort(event.target.value)}><option value="name">Name A–Z</option><option value="stock">Lowest stock first</option><option value="newest">Newest first</option></select>{filtered && <button className="adm-text-button" onClick={() => {props.onQuery('');props.onStatus('');props.onStock('');}}>Clear filters</button>}</div>
      {props.loading ? <AdminSkeleton label="Loading products"/> : !props.products.length ? <AdminEmptyState icon={Package} title={filtered ? 'No products match your filters' : 'Your product collection starts here'} description={filtered ? 'Try a different name, visibility or stock filter.' : 'Add a product with its approved details, photograph and genuine stock quantity.'}/> : <><p className="adm-catalog-scroll-hint">Swipe the table to see all stock and management actions.</p><div className="adm-table-scroll" role="region" aria-label="Product table" tabIndex={0}><table className={props.inventory ? 'adm-inventory-table' : 'adm-products-table'}><thead><tr>{(props.inventory ? ['Product', 'On hand', 'Reserved', 'Available', 'Location & movement', 'Stock status', 'Actions'] : ['Product', 'Price', 'Available stock', 'Visibility', 'Actions']).map(label => <th key={label}>{label}</th>)}</tr></thead><tbody>{props.products.map(product => {
        const available = Math.max(0, product.stock - (product.reserved || 0));
        const allocations = Object.entries(product.stockByLocation || {}).filter(([, count])=>count > 0);
        return <tr key={product._id}><td><div className="adm-catalog-product">{product.image ? <img src={product.image} alt=""/> : <span className="adm-catalog-fallback"><Package size={20}/></span>}<div><strong>{product.name}</strong><small>{product.sku}</small></div></div></td>{props.inventory ? <><td className="adm-numeric">{product.stock}</td><td className="adm-numeric adm-muted-cell">{product.reserved || 0}</td><td className="adm-numeric"><strong>{available}</strong></td><td className="adm-location-cell">{allocations.length? allocations.map(([id,count])=><span key={id}>{props.locations?.find(item=>item.id===id)?.name || id} <b>{count}</b></span>):<span>Unallocated</span>}<small>{product.lastMovementAt ? recordDate(product.lastMovementAt,true) : props.locations ? 'No movement recorded' : 'See movement history'}</small></td><td><span className={'adm-stock-label '  + (available === 0 ? 'is-empty' : available <= props.lowStockThreshold ? 'is-low' : 'is-available')}><i/>{available === 0 ? 'Out of stock' : available <= props.lowStockThreshold ? 'Low stock' : 'In stock'}</span></td></> : <><td className="adm-numeric">£{(product.pricePence / 100).toFixed(2)}</td><td><div className="adm-catalog-availability"><strong>{available}</strong><span className={'adm-stock-label ' + (available === 0 ? 'is-empty' : available <= props.lowStockThreshold ? 'is-low' : 'is-available')}>{available === 0 ? 'Out of stock' : available <= props.lowStockThreshold ? 'Low stock' : 'In stock'}</span></div></td><td><StatusBadge value={product.status}/></td></>}<td><div className="adm-catalog-actions">{props.inventory && <><button className="adm-button" onClick={() => open(product,'adjust')}><Boxes size={15}/>Adjust stock</button><button className="adm-row-action" onClick={() => open(product,'history')}><History size={15}/>History</button><button className="adm-row-action" onClick={()=>open(product,'transfer')}>Move stock</button></>}<button className="adm-row-action" onClick={() => props.onEdit(product)}>Edit<ArrowUpRight size={15}/></button>{!props.inventory && <button className="adm-catalog-delete" disabled={props.busy} aria-label={'Delete ' + product.name} onClick={() => props.onDelete(product)}><Trash2 size={15}/><span>Delete</span></button>}</div></td></tr>;
      })}</tbody></table></div></>}
      {!props.loading && <AdminPagination page={props.page} total={props.total} onPage={props.onPage}/>}
    </div>
    <Dialog.Root open={!!selected} onOpenChange={open => {if (!open) setSelected(null);}}><Dialog.Portal><Dialog.Overlay className="adm-dialog-overlay"/><Dialog.Content className="adm-record-drawer adm-stock-drawer" onCloseAutoFocus={event => {event.preventDefault();trigger.current?.focus({preventScroll:true});}}><Dialog.Close className="adm-dialog-close" aria-label="Close stock details"><X size={20}/></Dialog.Close><header><span className="adm-detail-kicker">Inventory</span><Dialog.Title>{mode === 'history' ? 'Stock history' : mode==='transfer'?'Move stock':'Adjust stock'}</Dialog.Title><Dialog.Description>{selected?.name} · {selected?.sku}</Dialog.Description></header>{error && <AdminNotice error>{error}</AdminNotice>}{selected && <><div className="adm-stock-facts"><div><span>On hand</span><strong>{selected.stock}</strong></div><div><span>Reserved</span><strong>{selected.reserved || 0}</strong></div><div><span>Available</span><strong>{Math.max(0,selected.stock - (selected.reserved || 0))}</strong></div></div>{mode === 'history' ? <section className="adm-stock-timeline"><h3>Latest recorded movements</h3>{historyLoading ? <AdminSkeleton label="Loading inventory history"/> : movements.length ? <ol>{movements.map((movement,index) => <li key={index}><span className={'adm-stock-delta ' + (movement.delta > 0 ? 'is-positive' : '')}>{movement.delta > 0 ? '+' : ''}{movement.delta}{movement.reservedDelta ? ' · reserved '+movement.reservedDelta : ''}</span><div><strong>{movement.reason || 'Stock adjustment'}</strong>{movement.fromLocation&&<p>{movement.units} units from {movement.fromLocation} to {movement.toLocation}</p>}<p>{movement.actorName || 'Actor not recorded'}</p>{(movement.batch||movement.expiry||movement.supplier)&&<p>{[movement.batch&&'Lot '+movement.batch,movement.expiry&&'Expiry '+movement.expiry,movement.supplier&&'Supplier '+movement.supplier].filter(Boolean).join(' · ')}</p>}<time>{recordDate(movement.createdAt,true)}</time></div></li>)}</ol> : <AdminEmptyState title="No movements recorded" description="Adjustments and order movements will appear here once recorded."/>}</section> : mode==='transfer'?<StockTransfer product={selected} onSaved={()=>{setSelected(null);setMessage('Stock moved.');props.onRefresh()}}/>:<form className="adm-stock-form" onSubmit={adjust} noValidate><section className="adm-drawer-section"><h3>Stock change</h3><div className="adm-stock-direction" role="group" aria-label="Adjustment direction"><button type="button" aria-pressed={direction === 1} onClick={() => {setDirection(1);setMovementKind("correction")}}><Plus size={16}/>Add stock</button><button type="button" aria-pressed={direction === -1} onClick={() => {setDirection(-1);setMovementKind("correction")}}><ArrowDownLeft size={16}/>Remove stock</button></div><div className="adm-editor-field"><label htmlFor="stock-movement">Movement type</label><select id="stock-movement" value={movementKind} onChange={event=>setMovementKind(event.target.value)}><option value="correction">Stock count correction</option>{direction===1?<option value="received">New stock received</option>:<><option value="damaged">Damaged stock</option><option value="quarantine">Quarantine</option><option value="expired">Expired stock</option></>}</select></div>
    <div className="adm-editor-field"><label htmlFor="stock-batch">Batch or lot (optional)</label><input id="stock-batch" name="batch" maxLength={120}/></div>
    <div className="adm-editor-field"><label htmlFor="stock-expiry">Expiry date (optional)</label><input id="stock-expiry" name="expiry" type="date"/></div>
    {direction===1&&<div className="adm-editor-field"><label htmlFor="stock-supplier">Supplier reference (optional)</label><input id="stock-supplier" name="supplier" maxLength={120}/></div>}<div className="adm-editor-field"><label htmlFor="stock-quantity">Quantity</label><input ref={amount} id="stock-quantity" name="quantity" type="number" inputMode="numeric" min="1" step="1" value={quantity} onChange={event => {setQuantity(event.target.value);setError('');}} disabled={saving}/></div><div className="adm-editor-field"><label htmlFor="stock-reason">Reason for adjustment</label><textarea id="stock-reason" name="reason" rows={3} maxLength={500} value={reason} onChange={event => {setReason(event.target.value);setError('');}} placeholder="For example, new delivery or a stock-count correction." disabled={saving}/></div><div className="adm-adjustment-preview"><span>On hand after adjustment</span><strong>{selected.stock}<ArrowUpRight size={17}/>{Number.isFinite(projected) ? projected : '—'}</strong></div><p className="adm-field-help">The change is recorded in inventory history. Reserved units cannot be removed.</p></section><div className="adm-drawer-actions"><button type="button" className="adm-button" onClick={() => setSelected(null)} disabled={saving}>Cancel</button><button className="adm-button-primary" disabled={saving}>{saving ? 'Applying…' : 'Apply adjustment'}</button></div></form>}</>}</Dialog.Content></Dialog.Portal></Dialog.Root>
  </div>;
}

async function exportInventory() {
  type Row={sku:string;name:string;stock:number;reserved?:number;damaged?:number;quarantine?:number;expired?:number;updatedAt?:string;stockByLocation?:Record<string,number>}
  const data=await api<{items:Row[];total:number;lowStockThreshold:number;locations:{id:string;name:string}[]}>('/admin/store-operations/inventory-report')
  if(data.total>data.items.length)throw Error('The inventory report exceeds the export limit.')
  const cell=(value:unknown)=>{
    const text=String(value??'')
    return '"'+(/^[\s]*[=+@-]/.test(text)?"'":'')+text.replaceAll('"','""')+'"'
  }
  const rows=data.items.map(row=>[row.sku,row.name,row.stock,row.reserved??0,Math.max(0,row.stock-(row.reserved??0)),row.damaged??0,row.quarantine??0,row.expired??0,row.updatedAt??'',Object.entries(row.stockByLocation||{}).filter(([,count])=>count>0).map(([id,count])=>(data.locations.find(location=>location.id===id)?.name||id)+': '+count).join(' | ')].map(cell).join(','))
  const url=URL.createObjectURL(new Blob([['SKU,Product,On hand,Reserved,Available,Damaged,Quarantine,Expired,Updated,Location breakdown',...rows].join('\r\n')],{type:'text/csv;charset=utf-8'}))
  const download=document.createElement('a')
  download.href=url;download.download='shenerio-inventory.csv';download.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}

function StockTransfer({product,onSaved}:{product:EditableProduct;onSaved:()=>void}){
  const [locations,setLocations]=useState<{id:string;name:string;active:boolean}[]>();
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [from,setFrom]=useState('');
  const [to,setTo]=useState('');
  const [quantity,setQuantity]=useState('');
  const {confirm,dialog}=useAdminConfirm();
  useEffect(()=>{
    const abort=new AbortController();
    void api<{id:string;name:string;active:boolean}[]>('/admin/store-operations/inventory-locations','GET',undefined,{},abort.signal)
      .then(setLocations).catch(error=>{if(!abort.signal.aborted)setError(error.message)});
    return()=>abort.abort();
  },[]);
  const allocations=product.stockByLocation||{};
  const unassigned=product.stock-Object.values(allocations).reduce((sum,units)=>sum+units,0);
  const countAt=(id:string)=>id ? allocations[id] || 0 : unassigned;
  const nameAt=(id:string)=>id ? locations?.find(location=>location.id===id)?.name || id : 'Unassigned stock';
  const units=Number(quantity);
  const valid=from!==to && Number.isSafeInteger(units) && units>0 && units<=countAt(from);
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy || !valid)return;
    const data=new FormData(event.currentTarget);
    if(!await confirm({title:'Confirm stock transfer',description:`Move ${units} units from ${nameAt(from)} to ${nameAt(to)}. Store-wide stock stays at ${product.stock} units.`,confirmLabel:'Confirm transfer'}))return;
    setBusy(true);setError('');
    try{
      await api('/admin/products/'+product._id+'/transfer','POST',{from,to,quantity:units,reason:data.get('reason')});
      onSaved();
    }catch(error){setError((error as Error).message);}
    finally{setBusy(false);}
  }
  return <section className="adm-drawer-section">
    {dialog}
    <p className="adm-field-help">Moving stock changes where units are held. Store-wide stock and reservations stay the same.</p>
    {error&&<AdminNotice error>{error}</AdminNotice>}
    {!locations && !error && <AdminSkeleton label="Loading dispatch locations"/>}
    {locations&&<form className="adm-ops-action adm-transfer-form" onSubmit={submit}>
      <label>From<select name="from" value={from} onChange={event=>setFrom(event.target.value)}><option value="">Unassigned stock · {unassigned} units</option>{Object.entries(allocations).filter(([,count])=>count>0).map(([id,count])=><option key={id} value={id}>{nameAt(id)} · {count} units</option>)}</select></label>
      <label>To<select name="to" value={to} onChange={event=>setTo(event.target.value)}><option value="">Unassigned stock</option>{locations.filter(location=>location.active).map(location=><option key={location.id} value={location.id}>{location.name}</option>)}</select></label>
      <label>Quantity<input name="quantity" required type="number" min="1" step="1" max={countAt(from)} value={quantity} onChange={event=>setQuantity(event.target.value)}/></label>
      <label>Reason for movement<input name="reason" required maxLength={500}/></label>
      {valid && <dl className="adm-stock-facts"><div><dt>{nameAt(from)} after move</dt><dd>{countAt(from)-units}</dd></div><div><dt>{nameAt(to)} after move</dt><dd>{countAt(to)+units}</dd></div></dl>}
      {from===to && <p className="adm-field-help">Choose a different destination from the source.</p>}
      <button className="adm-button-primary" disabled={busy || !valid}>{busy?'Moving…':'Move units'}</button>
    </form>}
  </section>;
}
