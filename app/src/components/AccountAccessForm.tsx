import {useRef,useState,type FormEvent} from 'react';
import {Link} from 'react-router';
import {ArrowUpRight,LockKeyhole} from 'lucide-react';
import {useAuth} from '@/context/AuthContext';
import {validateAccess,type AccessErrors,type AccessFields} from '@/lib/accountValidation';
import {readableError} from '@/lib/notifications';
import {Feedback} from './Feedback';
import PasswordField from './PasswordField';
export default function AccountAccessForm(){
  const auth=useAuth(),formRef=useRef<HTMLFormElement>(null);
  const [register,setRegister]=useState(false),[busy,setBusy]=useState(false),[errors,setErrors]=useState<AccessErrors>({}),[error,setError]=useState('');
  function values(form:HTMLFormElement):AccessFields{const f=new FormData(form);return{name:String(f.get('name')||'').trim(),email:String(f.get('email')||'').trim(),password:String(f.get('password')||'')};}
  function validateField(field:keyof AccessFields){if(formRef.current)setErrors(previous=>({...previous,[field]:validateAccess(values(formRef.current!),register)[field]}));}
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(busy)return;
    const fields=values(e.currentTarget),invalid=validateAccess(fields,register);setErrors(invalid);setError('');
    const first=Object.keys(invalid)[0];if(first){e.currentTarget.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();return;}
    setBusy(true);try{await auth.start(register,{email:fields.email,password:fields.password,...(register?{name:fields.name}:{})});}catch(e){setError(readableError(e));}finally{setBusy(false);}
  }
  return <>
    <p className="account-kicker">Your connection to the House</p><h1>{register?'Make yourself at home.':'Welcome back.'}</h1>
    <p className="account-access-intro">{register?'Your orders, saved details and everyday care, thoughtfully brought together.':'A personal space for your orders, saved addresses and everyday rituals.'}</p>
    <div className="account-auth-switch" role="group" aria-label="Account access">{[false,true].map(create=><button key={String(create)} type="button" disabled={busy} aria-pressed={register===create} onClick={()=>{setRegister(create);setErrors({});setError('');}}>{create?'Create account':'Sign in'}</button>)}</div>
    {error && <Feedback tone="error" title={register?'We couldn’t create your account':'We couldn’t sign you in'}>{error}</Feedback>}
    <form ref={formRef} noValidate onSubmit={submit} aria-busy={busy} key={String(register)}>
      {register && <div><label htmlFor="account-name">Full name</label><input id="account-name" name="name" autoComplete="name" required maxLength={120} disabled={busy} onChange={()=>{if(errors.name)validateField('name');}} aria-invalid={!!errors.name} aria-describedby={errors.name?'account-name-error':undefined}/>{errors.name && <span id="account-name-error" className="account-field-error">{errors.name}</span>}</div>}
      <div><label htmlFor="account-email">Email</label><input id="account-email" name="email" type="email" autoComplete="email" inputMode="email" required maxLength={254} disabled={busy} onChange={()=>{if(errors.email)validateField('email');}} aria-invalid={!!errors.email} aria-describedby={errors.email?'account-email-error':undefined}/>{errors.email && <span id="account-email-error" className="account-field-error">{errors.email}</span>}</div>
      <PasswordField name="password" autoComplete={register?'new-password':'current-password'} required minLength={register?12:1} maxLength={72} disabled={busy} onChange={()=>{if(errors.password)validateField('password');}} error={errors.password} help={register?'Use a unique password of at least 12 characters.':undefined}/>
      {!register && <Link className="account-forgot" to="/forgot-password">Forgot your password?</Link>}
      <button className="account-primary" disabled={busy}>{busy?'Checking your details…':register?'Create account':'Sign in'}<ArrowUpRight size={17} strokeWidth={1.4}/></button>
    </form>
    <p className="account-security-note"><LockKeyhole size={14} strokeWidth={1.3} aria-hidden="true"/>Email verification protects customer accounts.</p>
    <Link className="account-return" to="/shop">Continue exploring the collection</Link>
  </>;
}
