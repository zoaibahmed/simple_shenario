import {useRef,useState,useEffect} from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {X} from 'lucide-react';
type ConfirmOptions={title:string;description:string;confirmLabel?:string;destructive?:boolean};
export function useAdminConfirm(){
  const [options,setOptions]=useState<ConfirmOptions|null>(null),resolver=useRef<((value:boolean)=>void)|null>(null),returnFocus=useRef<HTMLElement|null>(null);
  useEffect(()=>()=>{resolver.current?.(false);},[]);
  function close(value:boolean){resolver.current?.(value);resolver.current=null;setOptions(null);}
  const confirm=(value:ConfirmOptions)=>new Promise<boolean>(resolve=>{resolver.current?.(false);returnFocus.current=document.activeElement as HTMLElement;resolver.current=resolve;setOptions(value);});
  const dialog=<Dialog.Root open={!!options} onOpenChange={open=>{if(!open)close(false);}}><Dialog.Portal><Dialog.Overlay className="adm-dialog-overlay adm-confirm-overlay"/><Dialog.Content className="adm-dialog" onCloseAutoFocus={event=>{event.preventDefault();const target=returnFocus.current;if(target?.isConnected&&!target.matches(":disabled"))target.focus({preventScroll:true});else document.querySelector<HTMLElement>(".admin-shell main h1")?.focus({preventScroll:true});returnFocus.current=null;}}><Dialog.Close aria-label="Close confirmation" className="adm-dialog-close"><X size={19}/></Dialog.Close><Dialog.Title>{options?.title}</Dialog.Title><Dialog.Description>{options?.description}</Dialog.Description><div className="adm-dialog-actions"><button onClick={()=>close(false)}>Keep unchanged</button><button className={options?.destructive?'adm-button-danger':'adm-button-primary'} onClick={()=>close(true)}>{options?.confirmLabel||'Confirm'}</button></div></Dialog.Content></Dialog.Portal></Dialog.Root>;
  return {confirm,dialog};
}
