"use client";
import {useCallback,useEffect,useState} from 'react';
export type MarketplaceData={shops:Record<string,any>[];products:Record<string,any>[];services:Record<string,any>[];events:Record<string,any>[];categories:Record<string,any>[];dbConnected?:boolean};
const empty:MarketplaceData={shops:[],products:[],services:[],events:[],categories:[],dbConnected:true};
let pending:Promise<MarketplaceData>|null=null;let cached:MarketplaceData|null=null;let loadedAt=0;
export function loadMarketplace(force=false){
 if(!force&&cached&&Date.now()-loadedAt<30000)return Promise.resolve(cached);
 if(pending)return pending;
 pending=Promise.all([fetch('/api/discovery',{cache:'no-store'}),fetch('/api/categories',{cache:'no-store'})]).then(async([catalog,taxonomy])=>{const[data,categories]=await Promise.all([catalog.json(),taxonomy.json()]);if(!catalog.ok||!taxonomy.ok)throw new Error('We couldn’t load the latest local listings. Please try again.');cached={...empty,...data,dbConnected:Boolean(data.dbConnected),categories:categories.categories||[]};loadedAt=Date.now();return cached!;}).finally(()=>{pending=null;});return pending;
}
export function useMarketplace(){
 const[data,setData]=useState<MarketplaceData>(cached||empty);const[loading,setLoading]=useState(!cached);const[error,setError]=useState('');
 const refresh=useCallback(async()=>{setLoading(true);try{setData(await loadMarketplace(true));setError('');}catch(error){setError(error instanceof Error?error.message:'Unable to load listings.');}finally{setLoading(false);}},[]);
 useEffect(()=>{let active=true;const load=(force=false)=>{void loadMarketplace(force).then(data=>{if(active){setData(data);setError('');}}).catch(error=>{if(active)setError(error.message);}).finally(()=>{if(active)setLoading(false);});};
 const update=()=>{if(document.visibilityState==='visible')load(true);};load();const timer=setInterval(update,300000);window.addEventListener('focus',update);window.addEventListener('storage',update);window.addEventListener('needora_portal_sync',update);
 return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',update);window.removeEventListener('storage',update);window.removeEventListener('needora_portal_sync',update);};},[]);return{data,loading,error,refresh};
}
