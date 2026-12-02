import {useEffect, useRef, useState, type FormEvent} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {ArrowUpRight, Check, LockKeyhole, Search, Shield, ShieldCheck, UserPlus, X} from 'lucide-react';
import {api} from '@/lib/api';
import {useAuth} from '@/context/AuthContext';
import {canOpenAdminPage} from '@/lib/adminAccess';
import {AdminEmptyState, AdminNotice, AdminSkeleton} from '@/components/admin/AdminUI';
import PasswordField from '@/components/PasswordField';

type Person = {_id: string; name: string; email: string; role: string};
const roles = [
  ['CUSTOMER_SUPPORT', 'Customer support', 'Customer accounts, contact enquiries and support conversations.'],
  ['CONTENT_MANAGER', 'Content manager', 'Reviews, customer media, comparisons, storefront announcements and reviewed editorial content.'],
  ['ORDER_MANAGER', 'Order manager', 'Orders, fulfilment and business reports.'],
  ['STORE_MANAGER', 'Store manager', 'Daily commerce, inventory, customer engagement and content.'],
  ['ADMIN', 'Administrator', 'Store operations, settings and audit history. Team access remains owner-managed.'],
  ['SUPER_ADMIN', 'Owner', 'Full store access, including staff accounts and permissions.'],
  ['CUSTOMER', 'Customer — no staff access', 'Customer account only. No access to store management.'],
];
const pages = ['Overview', 'Products', 'Inventory', 'Orders', 'Returns & refunds', 'Customers', 'Promotions', 'Contact enquiries', 'Live chat', 'Newsletter', 'Reviews', 'Customer media', 'Before & After', 'Announcements', 'Editorial content', 'Reports', 'Shipping', 'Payment methods', 'Checkout settings', 'System settings', 'Staff & permissions', 'Audit logs'];
const label = (role: string) => roles.find(row => row[0] === role)?.[1] || role;
function RoleGuide({role}: {role: string}) {return <><p className="adm-role-description">{roles.find(row => row[0] === role)?.[2]}</p><div className="adm-role-capabilities">{pages.filter(page => canOpenAdminPage(role,page)).map(page => <span key={page}><Check size={13}/>{page === 'Overview' ? 'Dashboard' : page === 'Reports' ? 'Analytics' : page}</span>)}</div></>;}
export default function StaffPanel({token}: {token: string}) {
  const auth = useAuth(), trigger = useRef<HTMLElement | null>(null), form = useRef<HTMLFormElement>(null);
  const [staff, setStaff] = useState<Person[]>([]), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState(''), [message, setMessage] = useState('');
  const [query, setQuery] = useState(''), [roleFilter, setRoleFilter] = useState(''), [guideRole, setGuideRole] = useState('CUSTOMER_SUPPORT'), [newRole, setNewRole] = useState('CUSTOMER_SUPPORT'), [open, setOpen] = useState(false), [errors, setErrors] = useState<Record<string,string>>({});
  useEffect(() => {const controller = new AbortController();void api<{items: Person[]}>('/admin/staff', 'GET', undefined, {Authorization: 'Bearer ' + token}, controller.signal).then(result => setStaff(result.items)).catch(error => {if (!controller.signal.aborted) setError(error.message);}).finally(() => {if (!controller.signal.aborted) setLoading(false);});return () => controller.abort();}, [token]);
  async function load() {const result = await api<{items: Person[]}>('/admin/staff');setStaff(result.items);}
  const [roleChange,setRoleChange]=useState<{person:Person;role:string}>();
  async function updateRole(person: Person, role: string, ownerPassword:FormDataEntryValue|null) {
    if (busy || role === person.role) return;
    setBusy(true);setError('');setMessage('');
    try {await api('/admin/staff/' + person._id, 'PATCH', {role,ownerPassword});await load();setRoleChange(undefined);setMessage('Staff permissions updated. Existing sessions were signed out.');}
    catch (error) {setError((error as Error).message);}finally {setBusy(false);}
  }
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();if (busy) return;
    const data = new FormData(event.currentTarget), name = String(data.get('name') || '').trim(), email = String(data.get('email') || '').trim(), password = String(data.get('password') || ''), invalid: Record<string,string> = {};
    if (!name || name.length > 120) invalid.name = 'Enter the staff member’s name, up to 120 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) invalid.email = 'Enter a valid email address.';
    if (password.length < 16 || new TextEncoder().encode(password).length > 72) invalid.password = 'Use a unique password of at least 16 characters, up to 72 bytes.';
    setErrors(invalid);const first = Object.keys(invalid)[0];if (first) {form.current?.querySelector<HTMLElement>('[name="' + first + '"]')?.focus();return;}
    setBusy(true);setError('');setMessage('');
    try {await api('/admin/staff', 'POST', {name,email,password,role:newRole,ownerPassword:data.get('ownerPassword')});await load();setOpen(false);setMessage('Staff account created. Share its credentials securely.');}
    catch (error) {setError((error as Error).message);}finally {setBusy(false);}
  }
  const visible = staff.filter(person => (!roleFilter || person.role === roleFilter) && [person.name,person.email,label(person.role)].join(' ').toLowerCase().includes(query.toLowerCase()));
  return <div className="adm-team-workspace"><div className="adm-module-header"><p>Give each person the access they need. Owner accounts control staff permissions.</p><button className="adm-button-primary" onClick={() => {trigger.current = document.activeElement as HTMLElement;setErrors({});setError('');setNewRole('CUSTOMER_SUPPORT');setOpen(true);}}><UserPlus size={16}/>Add staff member</button></div>{error && !open && <AdminNotice error>{error}</AdminNotice>}{message && <AdminNotice>{message}</AdminNotice>}
    <div className="adm-team-layout"><section className="adm-record-surface"><div className="adm-record-toolbar"><label className="adm-record-search"><Search size={17}/><input aria-label="Search staff" placeholder="Search name, email or role…" value={query} onChange={event => setQuery(event.target.value)}/></label><select aria-label="Filter staff by role" value={roleFilter} onChange={event => setRoleFilter(event.target.value)}><option value="">All roles</option>{roles.filter(row => row[0] !== 'CUSTOMER').map(([value,name]) => <option key={value} value={value}>{name}</option>)}</select><span className="adm-record-total">{staff.length} staff accounts</span></div>
      {loading ? <AdminSkeleton label="Loading staff accounts"/> : !visible.length ? <AdminEmptyState title="No staff match your filters" description="Try another name or clear the role filter." action={<button className="adm-button" onClick={() => {setQuery('');setRoleFilter('');}}>Clear filters</button>}/> : <div className="adm-table-scroll" role="region" aria-label="Staff directory" tabIndex={0}><table className="adm-team-table"><thead><tr><th>Team member</th><th>Access</th><th>Manage role</th></tr></thead><tbody>{visible.map(person => <tr key={person._id}><td><div className="adm-person-cell"><span className="adm-person-avatar">{(person.name || person.email).split(/\s+/).slice(0,2).map(value => value[0]).join('').toUpperCase()}</span><div><strong>{person.name || 'Staff member'}{person._id === auth.user?._id && <span className="adm-your-account">You</span>}</strong><small>{person.email}</small></div></div></td><td><span className="adm-access-badge"><ShieldCheck size={14}/>{label(person.role)}</span></td><td>{person._id === auth.user?._id ? <span className="adm-owner-protected"><LockKeyhole size={14}/>Owner permissions protected</span> : <select aria-label={'Role for ' + person.email} value={person.role} onChange={event => setRoleChange({person,role:event.target.value})} disabled={busy}>{roles.map(([value,name]) => <option value={value} key={value}>{name}</option>)}</select>}</td></tr>)}</tbody></table></div>}
    </section><aside className="adm-permissions-guide"><span className="adm-guide-icon"><Shield size={24}/></span><h2>Understand the access</h2><p>Select a role to see the pages it can manage.</p><label htmlFor="role-guide">Role guide</label><select id="role-guide" value={guideRole} onChange={event => setGuideRole(event.target.value)}>{roles.filter(row => row[0] !== 'CUSTOMER').map(([value,name]) => <option value={value} key={value}>{name}</option>)}</select><RoleGuide role={guideRole}/><p className="adm-guide-note"><LockKeyhole size={15}/>Role changes sign out existing sessions. Your own owner permissions cannot be changed here.</p></aside></div>
    <Dialog.Root open={Boolean(roleChange)} onOpenChange={value=>{if(!value)setRoleChange(undefined)}}><Dialog.Portal><Dialog.Overlay className="adm-dialog-overlay"/><Dialog.Content className="adm-record-drawer">
      <Dialog.Close className="adm-dialog-close" aria-label="Close permission change"><X size={20}/></Dialog.Close>
      <Dialog.Title>Confirm staff permissions</Dialog.Title><Dialog.Description>{roleChange?.person.name} will be assigned {roleChange&&label(roleChange.role)}. Existing sessions will be signed out.</Dialog.Description>
      {error&&<AdminNotice error>{error}</AdminNotice>}
      <form onSubmit={event=>{event.preventDefault();if(roleChange)void updateRole(roleChange.person,roleChange.role,new FormData(event.currentTarget).get('ownerPassword'))}}>
        <PasswordField label="Your current password" name="ownerPassword" autoComplete="current-password" required/>
        <button className="adm-button-primary" disabled={busy}>Update staff access</button>
      </form>
    </Dialog.Content></Dialog.Portal></Dialog.Root>
    <Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Portal><Dialog.Overlay className="adm-dialog-overlay"/><Dialog.Content className="adm-record-drawer adm-staff-drawer" onCloseAutoFocus={event => {event.preventDefault();trigger.current?.focus({preventScroll:true});}}><Dialog.Close className="adm-dialog-close" aria-label="Close staff form"><X size={20}/></Dialog.Close><header><span className="adm-detail-kicker">Team access</span><Dialog.Title>Add staff member</Dialog.Title><Dialog.Description>Create an account with a clear role. No invitation email is sent automatically.</Dialog.Description></header>{error && <AdminNotice error>{error}</AdminNotice>}<form ref={form} noValidate onSubmit={create} className="adm-staff-form"><section className="adm-drawer-section"><h3>Staff details</h3>{[['name','Full name'],['email','Email address']].map(([key,label]) => <div className="adm-editor-field" key={key}><label htmlFor={'staff-' + key}>{label}</label><input id={'staff-' + key} name={key} type={key === 'email' ? 'email' : 'text'} autoComplete={key === 'email' ? 'off' : 'name'} maxLength={key === 'email' ? 254 : 120} disabled={busy} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? 'staff-' + key + '-error' : undefined}/>{errors[key] && <p className="adm-field-error" id={'staff-' + key + '-error'}>{errors[key]}</p>}</div>)}<PasswordField label="Temporary password" name="password" autoComplete="new-password" minLength={16} maxLength={72} disabled={busy} error={errors.password} help="Use at least 16 characters and share it securely with this staff member."/></section><section className="adm-drawer-section"><h3>Permissions</h3><label htmlFor="new-staff-role">Role</label><select id="new-staff-role" name="role" value={newRole} onChange={event => setNewRole(event.target.value)} disabled={busy}>{roles.filter(row => row[0] !== 'CUSTOMER').map(([value,name]) => <option value={value} key={value}>{name}</option>)}</select><RoleGuide role={newRole}/><PasswordField label="Your current password" name="ownerPassword" autoComplete="current-password" required/></section><div className="adm-drawer-actions"><button type="button" className="adm-button" onClick={() => setOpen(false)} disabled={busy}>Cancel</button><button className="adm-button-primary" disabled={busy}>{busy ? 'Creating account…' : 'Create staff account'}<ArrowUpRight size={15}/></button></div></form></Dialog.Content></Dialog.Portal></Dialog.Root>
  </div>;
}
