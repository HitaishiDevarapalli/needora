"use client";
import {useEffect,useState} from 'react';
export default function CampaignReview(){
 const[rows,setRows]=useState<Array<Record<string,any>>>([]);const[error,setError]=useState('');
 const load=async()=>{try{const response=await fetch('/api/advertisements?review=true',{cache:'no-store'});const body=await response.json();if(!response.ok)throw new Error(body.error);setRows(body.data);setError('');}catch(error){setError(error instanceof Error?error.message:'Unable to load campaigns.');}};
 useEffect(()=>{void load();},[]);
 const review=async(reviewId:string,status:string)=>{try{const response=await fetch('/api/advertisements',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({reviewId,status})});const body=await response.json();if(!response.ok)throw new Error(body.error);await load();}catch(error){setError(error instanceof Error?error.message:'Unable to review campaign.');}};
 return <section className="mb-8 rounded-2xl border bg-white p-6"><h2 className="mb-4 text-xl font-bold">Partner campaign reviews</h2>{error&&<p role="alert" className="text-red-700">{error}</p>}{!rows.length&&<p>No campaigns submitted.</p>}{rows.map(row=><article key={row.id} className="my-4 rounded-xl border p-4"><h3 className="font-bold">{row.title}</h3><p>{row.businessName} · {row.targetCity} · {row.status}</p><p className="my-2 text-sm">{row.description}</p><p className="text-xs">Destination {row.destinationUrl}</p><div className="mt-3 flex gap-3"><button onClick={()=>void review(row.id,'Active')} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm text-white">Approve</button><button onClick={()=>void review(row.id,'Rejected')} className="rounded-lg border px-4 py-2 text-sm">Reject</button></div></article>)}</section>;
}
