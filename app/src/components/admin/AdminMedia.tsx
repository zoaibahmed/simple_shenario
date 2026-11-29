import {useEffect,useState} from 'react';
import {ImageOff} from 'lucide-react';
import {apiBase} from '@/lib/api';
export default function AdminMedia({source,token,label,video=false}:{source?:string;token:string;label:string;video?:boolean}){
  const [preview,setPreview]=useState<{source:string;url:string;failed:boolean}>({source:'',url:'',failed:false});
  useEffect(()=>{let active=true,url='';const controller=new AbortController();
    void Promise.resolve().then(async()=>{
      if(!source)return;
      const parsed=new URL(source,apiBase),protectedAsset=parsed.origin===new URL(apiBase).origin&&parsed.pathname.startsWith(new URL(apiBase).pathname+'/customer-assets/');
      if(protectedAsset){const response=await fetch(source+'/private',{headers:{Authorization:'Bearer '+token},signal:controller.signal});if(!response.ok)throw Error('Preview unavailable');url=URL.createObjectURL(await response.blob());}
      if(active)setPreview({source,url:url||source,failed:false});
    }).catch(()=>{if(active)setPreview({source:source||'',url:'',failed:true});});
    return()=>{active=false;controller.abort();if(url)URL.revokeObjectURL(url);};
  },[source,token]);
  if(!source||preview.source!==source||preview.failed)return <div className="adm-media-placeholder"><ImageOff size={21}/><span>{source?'Private preview loading / unavailable':'No media supplied'}</span></div>;
  return video?<video controls src={preview.url} aria-label={label}/>:<img src={preview.url} alt={label} onError={()=>setPreview(previous=>({...previous,failed:true}))}/>;
}
