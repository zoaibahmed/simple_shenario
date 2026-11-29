export type ContactValues = { name:string;email:string;subject:string;order:string;message:string }
export function validateContact(form:ContactValues) {
  const errors:Partial<Record<keyof ContactValues,string>>={}
  if(!form.name.trim())errors.name='Enter your full name.'
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))errors.email='Enter a valid email address.'
  if(!form.subject.trim())errors.subject='Enter an enquiry subject.'
  if(!form.message.trim())errors.message='Enter your message.'
  return errors
}
export function contactPayload(form:ContactValues) { return Object.fromEntries(Object.entries(form).map(([key,value])=>[key,value.trim()])) }
