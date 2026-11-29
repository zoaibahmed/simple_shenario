export type AccessFields={name:string;email:string;password:string};
export type AccessErrors=Partial<Record<keyof AccessFields,string>>;
export function validateAccess(values:AccessFields,register:boolean):AccessErrors{
  const errors:AccessErrors={};
  if(register && !values.name.trim())errors.name='Enter your full name.';
  else if(register && values.name.trim().length>120)errors.name='Keep your name within 120 characters.';
  if(!values.email.trim())errors.email='Enter your email address.';
  else if(values.email.trim().length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()))errors.email='Enter a valid email address, such as name@example.com.';
  if(!values.password)errors.password='Enter your password.';
  else if(register && values.password.length<12)errors.password='Use at least 12 characters for your password.';
  else if(values.password.length>72 || new TextEncoder().encode(values.password).length>72)errors.password='Use a shorter password, or fewer symbols.';
  return errors;
}
