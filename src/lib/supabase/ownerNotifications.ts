import 'server-only';
import {getSupabaseServiceClient} from './server';
export async function ownerNotifications(customerId:string){
 const db=getSupabaseServiceClient();if(!db)throw new Error('Notifications unavailable.');
 const result=await db.from('notifications').select('id,title,message,is_read,created_at').eq('user_id',customerId).order('created_at',{ascending:false}).limit(100);
 if(result.error)throw new Error('Unable to load notifications.');return result.data.map(row=>({...row,isRead:row.is_read,createdAt:row.created_at}));
}
