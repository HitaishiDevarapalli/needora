import 'server-only';
import {getSupabaseServiceClient} from './server';
export async function requireOwnedVerification(customerId:string,path:string){
 if(!path.startsWith(customerId+'/')||path.includes('..')||path.includes('://')||path.slice(customerId.length+1).includes('/'))throw new Error('Upload your verification document privately using this form.');
 const db=getSupabaseServiceClient();if(!db)throw new Error('Storage unavailable.');
 const name=path.slice(customerId.length+1);
 const files=await db.storage.from('verification-docs').list(customerId,{search:name,limit:10});
 if(files.error||!files.data.some(row=>row.name===name))throw new Error('Upload the verification document before submitting.');
}
