import {useEffect, useRef, useState, type FormEvent} from 'react';
import {ArrowLeft, CalendarDays, Check, Eye, ShieldCheck, Tag, Truck} from 'lucide-react';
import {api, type ApiProduct} from '@/lib/api';
import {deliveryCountries} from '@/lib/checkout';
import {recordGroups, recordNames, recordPayload, recordValues, validateRecord, parseLocalDate, localDateInput, type AdminRecord, type RecordField} from '@/lib/adminRecords';
import {readableError} from '@/lib/notifications';
import {useAdminConfirm} from './useAdminConfirm';
import {AdminNotice, StatusBadge} from './AdminUI';
import AdminMedia from './AdminMedia';

function previewDate(value: string) {const date = parseLocalDate(value || '');return date ? new Intl.DateTimeFormat('en-GB', {dateStyle: 'medium', timeStyle: 'short'}).format(date) : 'Not set';}

export default function AdminRecordEditor({kind, record, token, onClose, onSaved}: {kind: string; record: AdminRecord | null; token: string; onClose: () => void; onSaved: () => void}) {
  const meta = recordNames[kind], groups = recordGroups[kind] || [], form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState(() => recordValues(kind, record)), [status, setStatus] = useState(String(record?.status || 'draft'));
  const [claims, setClaims] = useState(record?.claimsApproved === true), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>(() => Object.fromEntries(groups.flatMap(group => group.fields).filter(field => field.type === 'date' && record?.[field.key] && !localDateInput(record[field.key])).map(field => [field.key, 'This stored date could not be read. Choose a new date.'])));
  const [products, setProducts] = useState<ApiProduct[]>([]), [preview, setPreview] = useState(() => recordValues(kind, record));
  const {confirm, dialog} = useAdminConfirm();
  const customerContent = ['reviews', 'media', 'comparisons'].includes(kind);
  useEffect(() => {
    if (!customerContent) return;
    const controller = new AbortController();
    void api<{items: ApiProduct[]}>('/products', 'GET', undefined, {}, controller.signal).then(result => setProducts(result.items)).catch(() => {});
    return () => controller.abort();
  }, [customerContent]);
  function change(key: string, value: string) {setValues(previous => ({...previous, [key]: value})); setErrors(previous => ({...previous, [key]: ''})); setError('');}
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const invalid = validateRecord(kind, values, status);
    for (const field of groups.flatMap(group => group.fields).filter(field => field.type === 'date')) {
      const input = form.current?.elements.namedItem(field.key) as HTMLInputElement | null;
      if (input?.validity.badInput) invalid[field.key] = 'Enter a complete date with a four-digit year, for example 2026.';
    }
    if (customerContent && status === 'approved') {
      if (!values.consentRecord?.trim()) invalid.consentRecord = 'Add the publication permission reference.';
      if (!values.evidenceRecord?.trim()) invalid.evidenceRecord = 'Add the reviewed evidence reference.';
      if (!claims) invalid.claimsApproved = 'Confirm that consent, evidence and claims have been reviewed.';
    }
    setErrors(invalid); setError('');
    const first = Object.keys(invalid)[0];
    if (first) {form.current?.querySelector<HTMLElement>('[name="' + first + '"]')?.focus(); return;}
    if (['approved', 'archived'].includes(status) && !await confirm({title: status === 'approved' ? 'Publish reviewed content?' : 'Archive this content?', description: status === 'approved' ? 'Confirm that the content, permissions and commercial terms are approved. Publishing can make this visible to customers.' : 'This content will be removed from public display. Its records are retained.', confirmLabel: status === 'approved' ? 'Publish content' : 'Archive content'})) return;
    setBusy(true);
    try {await api('/admin/manage/' + kind + (record ? '/' + record._id : ''), record ? 'PATCH' : 'POST', recordPayload(kind, values, status, claims)); onSaved();}
    catch (error) {setError(readableError(error));}
    finally {setBusy(false);}
  }
  const names = Object.fromEntries(deliveryCountries), selectedCountries = (values.countries || '').split(',').filter(Boolean);
  function field(field: RecordField) {
    const id = 'record-' + field.key, invalid = errors[field.key], value = values[field.key] || '';
    const shared = {id, name: field.key, disabled: busy, required: field.required, 'aria-invalid': !!invalid, 'aria-describedby': invalid ? id + '-error' : field.help ? id + '-help' : undefined};
    return <div className={'adm-editor-field' + (['textarea', 'countries'].includes(field.type || '') ? ' adm-editor-field-wide' : '')} key={field.key}>
      <label htmlFor={id}>{field.label}</label>
      {field.type === 'countries' ? <fieldset className="adm-destination-picker" aria-label="Eligible destinations"><legend className="sr-only">Select eligible destinations</legend>{[...deliveryCountries, ...selectedCountries.filter(code => !names[code as keyof typeof names]).map(code => [code, code])].map(([code, label]) => <label key={code}><input type="checkbox" checked={selectedCountries.includes(code)} disabled={busy} onChange={event => change(field.key, (event.target.checked ? [...selectedCountries, code] : selectedCountries.filter(value => value !== code)).join(','))}/>{label}</label>)}</fieldset> : field.type === 'textarea' ? <textarea {...shared} value={value} onChange={event => change(field.key, event.target.value)} rows={field.key === 'text' ? 5 : 3} maxLength={10000}/> : field.type === 'product' ? <select {...shared} value={value} onChange={event => change(field.key, event.target.value)}><option value="">Choose a product</option>{products.map(product => <option key={product._id} value={product.legacyId || product._id}>{product.name}</option>)}{value && !products.some(product => (product.legacyId || product._id) === value) && <option value={value}>Existing product · {value}</option>}</select> : <input {...shared} type={field.type === 'date' ? 'datetime-local' : field.type === 'number' ? 'number' : 'text'} inputMode={field.type === 'media' ? 'url' : field.type === 'number' ? 'decimal' : undefined} value={value} onChange={event => change(field.key, event.target.value)} onBlur={() => {if (field.type === 'media') setPreview(previous => ({...previous, [field.key]: value}));}} maxLength={10000} min={field.type === 'number' ? 0 : undefined} max={field.type === 'date' ? '9999-12-31T23:59' : field.max} step={field.type === 'number' ? field.key === 'position' ? '1' : '0.01' : undefined}/>}
      {field.help && <p id={id + '-help'} className="adm-field-help">{field.help}</p>}{invalid && <p id={id + '-error'} className="adm-field-error">{invalid}</p>}
    </div>;
  }
  return <div className="adm-record-editor">{dialog}<button className="adm-back-link" onClick={onClose} disabled={busy}><ArrowLeft size={16}/>Back to {meta.title.toLowerCase()}</button><div className="adm-editor-intro"><h2>{record ? 'Edit ' : 'New '}{meta.singular}</h2><p>{meta.description}</p></div>{error && <AdminNotice error>{error}</AdminNotice>}
    <form ref={form} onSubmit={save} noValidate aria-busy={busy}><div className="adm-editor-layout"><div className="adm-editor-main">{groups.map(group => <section className="adm-editor-section" key={group.title}><header><h3>{group.title}</h3><p>{group.description}</p></header><div className="adm-editor-grid">{group.fields.map(field)}</div></section>)}</div>
      <aside className="adm-editor-aside">{Boolean(record?.consentWithdrawnAt)&&<AdminNotice error>Publication permission was withdrawn. New customer consent is required before publishing.</AdminNotice>}<section className="adm-editor-section adm-editor-publishing"><header><h3>Publication</h3><StatusBadge value={status}/></header><label htmlFor="record-status">Publication status</label><select id="record-status" name="status" value={status} onChange={event => {setStatus(event.target.value); setError('');}} disabled={busy}><option value="draft">Draft — keep private</option><option value="approved" disabled={!!record?.consentWithdrawnAt}>Published — reviewed and approved</option>{customerContent && <option value="rejected">Rejected — do not publish</option>}<option value="archived">Archived — remove from display</option></select><p className="adm-field-help">{status === 'approved' ? 'Publishing requires reviewed facts, permissions and terms.' : 'Changes remain private until you publish approved content.'}</p>{customerContent && <label className="adm-review-check"><input type="checkbox" name="claimsApproved" checked={claims} onChange={event => setClaims(event.target.checked)} disabled={busy}/><span>Evidence and claims reviewed; consent confirmed</span></label>}{errors.claimsApproved && <p className="adm-field-error">{errors.claimsApproved}</p>}</section>
        {kind === 'promotions' ? <section className="adm-offer-preview"><div className="adm-preview-kicker"><Eye size={15}/>Offer summary</div><span className="adm-preview-discount">{Number(values.discountPercent || 0)}<small>% off</small></span><h3>{values.name || 'Your promotion'}</h3>{values.code && <code>{values.code}</code>}<p>{values.text || 'Your approved offer message will appear here.'}</p><dl><div><dt>Minimum spend</dt><dd>£{Number(values.minimumPence || 0).toFixed(2)}</dd></div><div><dt>Starts</dt><dd>{previewDate(values.startsAt)}</dd></div><div><dt>Ends</dt><dd>{previewDate(values.endsAt)}</dd></div></dl>{Number(values.discountPercent) === 100 && <p className="adm-full-discount-note">This gives a full merchandise discount. Choose 10 for a 10% offer.</p>}</section> : kind === 'shipping' ? <section className="adm-editor-section"><Truck size={23}/><h3 className="adm-preview-name">{values.name || 'Your delivery service'}</h3><strong className="adm-preview-amount">£{Number(values.amountPence || 0).toFixed(2)}</strong><p className="adm-field-help">{selectedCountries.length} eligible destinations</p><div className="adm-destination-tags">{selectedCountries.map(code => <span key={code}>{names[code as keyof typeof names] || code}</span>)}</div>{Number(values.minimumPence) > 0 && <p className="adm-field-help">Free delivery from £{Number(values.minimumPence).toFixed(2)} under this rule.</p>}</section> : ['media', 'comparisons'].includes(kind) ? <section className="adm-editor-section"><header><h3>Submission preview</h3><p>Original media stays subject to publication approval.</p></header><div className={kind === 'comparisons' ? 'adm-preview-pair' : ''}>{(kind === 'comparisons' ? ['before', 'after'] : ['image', 'video'].filter(key => preview[key])).map(key => <figure key={key}><AdminMedia source={preview[key]} token={token} label={key + ' submission preview'} video={key === 'video'}/><figcaption>{key === 'image' ? 'Photograph' : key}</figcaption></figure>)}</div></section> : kind === 'announcements' ? <section className="adm-announcement-preview"><div className="adm-preview-kicker"><Eye size={15}/>Storefront message</div><blockquote>{values.text || 'Your announcement will appear here.'}</blockquote><p>{values.url || 'No destination link'}</p></section> : customerContent ? <section className="adm-editor-section"><ShieldCheck size={24}/><h3 className="adm-preview-name">Review before publishing</h3><p className="adm-field-help">Check the original submission, customer permission, attribution and any skincare claims. A draft is never customer evidence.</p>{kind === 'reviews' && values.text && <blockquote className="adm-review-quote">“{values.text}”</blockquote>}</section> : <section className="adm-editor-section"><Tag size={22}/><h3 className="adm-preview-name">Store preference</h3><p className="adm-field-help">Only save approved operational settings. Credentials belong in private server configuration.</p></section>}
        {kind === 'promotions' && <p className="adm-time-zone-note"><CalendarDays size={15}/>Browser time zone: {Intl.DateTimeFormat().resolvedOptions().timeZone}</p>}
      </aside></div><div className="adm-editor-actions"><p><Check size={15}/>Changes apply when you save.</p><button type="button" className="adm-button" onClick={onClose} disabled={busy}>Cancel</button><button className="adm-button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></div></form>
  </div>;
}
