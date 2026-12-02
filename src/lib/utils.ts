import {clsx,type ClassValue} from 'clsx';import {twMerge} from 'tailwind-merge';
export const cn=(...v:ClassValue[])=>twMerge(clsx(v));
export const money=(n:number)=>new Intl.NumberFormat('en-PK',{style:'currency',currency:'PKR',maximumFractionDigits:0}).format(n);
export const shortDate=(d:string)=>new Date(d+'T12:00:00').toLocaleDateString('en-PK',{day:'numeric',month:'short'});
export const nights=(a:string,b:string)=>Math.max(1,Math.round((new Date(b).getTime()-new Date(a).getTime())/86400000));
export const todayISO=()=>new Date().toISOString().slice(0,10);
