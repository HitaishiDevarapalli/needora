import env from '@next/env';import {createClient} from '@supabase/supabase-js';
env.loadEnvConfig(process.cwd());
const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const result=await db.auth.admin.listUsers({page:1,perPage:1000});if(result.error)throw new Error(result.error.message);
const account=result.data.users.find(user=>user.email?.toLowerCase()==='needora.tech@gmail.com');
if(!account){console.log(JSON.stringify({email:'needora.tech@gmail.com',registered:false}));process.exit(0);}
const profile=await db.from('customers').select('is_active,is_deleted').eq('id',account.id).maybeSingle();
const admin=await db.from('admin_users').select('role_key,is_active').eq('user_id',account.id).maybeSingle();
console.log(JSON.stringify({email:'needora.tech@gmail.com',registered:true,confirmed:Boolean(account.email_confirmed_at),customerActive:profile.data?.is_active,customerDeleted:profile.data?.is_deleted,existingAdminRole:admin.data?.role_key,existingAdminActive:admin.data?.is_active}));
