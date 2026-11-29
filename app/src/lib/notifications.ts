import { toast } from 'sonner';
export const notify={
  success:(title:string,description:string)=>toast.success(title,{description}),
  error:(title:string,description:string)=>toast.error(title,{description,duration:8000}),
};
export function readableError(error:unknown){
  const text=error instanceof Error?error.message:String(error);
  if(text==='Invalid credentials')return 'The email and password do not match. Check your details, or reset your password.';
  if(/failed to fetch|networkerror|network request failed/i.test(text))return 'We could not reach the service. Check your connection and try again.';
  return text;
}
