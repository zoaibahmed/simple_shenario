import { useSyncExternalStore } from 'react'
const key='shenerio-campaign-motion'
const listeners=new Set<()=>void>()
let value=false, initialised=false
function snapshot(){if(!initialised){initialised=true;try{value=sessionStorage.getItem(key)==='paused'}catch{ /* Optional preference only. */ }}return value}
function subscribe(callback:()=>void){listeners.add(callback);return()=>{listeners.delete(callback)}}
export function setCampaignMotionPaused(next:boolean){initialised=true;value=next;try{sessionStorage.setItem(key,next?'paused':'running')}catch{ /* In-memory preference remains usable. */ }listeners.forEach(callback=>callback())}
export function useCampaignMotionPaused(){return useSyncExternalStore(subscribe,snapshot,()=>false)}
