import {useEffect,useState} from 'react';
export const marketCountries = [['GB','United Kingdom'],['BD','Bangladesh']] as const;
export type MarketCountry = typeof marketCountries[number][0];
const key='shenerio-country';
export function countryPreference(): MarketCountry {try{return localStorage.getItem(key)==='BD'?'BD':'GB';}catch{return 'GB';}}
export function selectCountry(value: string){if(!marketCountries.some(([code])=>code===value))return;try{localStorage.setItem(key,value);}catch{/* The current-tab preference still works without storage. */}window.dispatchEvent(new CustomEvent('shenerio:country',{detail:value}));}
export function useCountryPreference(){const [country,setCountry]=useState<MarketCountry>(countryPreference);useEffect(()=>{const update=(event:Event)=>{if(event instanceof CustomEvent&&marketCountries.some(([code])=>code===event.detail))setCountry(event.detail);else setCountry(countryPreference());};window.addEventListener('shenerio:country',update);window.addEventListener('storage',update);return()=>{window.removeEventListener('shenerio:country',update);window.removeEventListener('storage',update);};},[]);return country;}
