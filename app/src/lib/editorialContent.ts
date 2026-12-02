import {useEffect,useState} from 'react';
import {api} from './api';
export type EditorialSection={heading:string;subheading:string;paragraphs:string[]};
export type EditorialImage={slot:string;src:string;alt:string;caption:string};
export type EditorialContent={key:string;title:string;subtitle:string;intro:string;sections:EditorialSection[];images:EditorialImage[]};
export function useEditorialContent(key:string,fallback:EditorialContent){const [value,setValue]=useState<{key:string;content:EditorialContent;disabled:boolean}>({key,content:fallback,disabled:false});useEffect(()=>{const controller=new AbortController();void api<{content:EditorialContent|null;disabled:boolean}>('/editorial/'+key,'GET',undefined,{},controller.signal).then(result=>setValue({key,content:result.content||fallback,disabled:result.disabled})).catch(()=>{});return()=>controller.abort();},[key,fallback]);return value.key===key?value:{key,content:fallback,disabled:false};}
