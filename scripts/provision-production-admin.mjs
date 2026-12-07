import env from '@next/env';import {createClient} from '@supabase/supabase-js';
env.loadEnvConfig(process.cwd());
const database=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const email='needora.tech@gmail.com';const redirectTo='https://needora-theta.vercel.app/auth/reset-password';
const users=await database.auth.admin.listUsers({page:1,perPage:1000});if(users.error)throw users.error;
let user=users.data.users.find(user=>user.email?.toLowerCase()===email);let invitationSent=false;
if(!user){const invitation=await database.auth.admin.inviteUserByEmail(email,{redirectTo,data:{full_name:'Needora Administrator'}});if(invitation.error)throw invitation.error;user=invitation.data.user;invitationSent=true;}
if(!user)throw new Error('Account setup did not return a user.');
const customer=await database.from('customers').upsert({id:user.id,email,full_name:user.user_metadata.full_name||'Needora Administrator'},{onConflict:'id',ignoreDuplicates:true});if(customer.error)throw customer.error;
const current=await database.from('admin_users').select('role_key').eq('user_id',user.id).maybeSingle();if(current.error)throw current.error;
const role=current.data?.role_key||'admin';
const saved=await database.from('admin_users').upsert({user_id:user.id,corporate_email:email,full_name:user.user_metadata.full_name||'Needora Administrator',role_key:role,is_active:true},{onConflict:'user_id'}).select('role_key,is_active').single();if(saved.error)throw saved.error;
console.log(JSON.stringify({email,invitationSent,adminRole:saved.data.role_key,adminActive:saved.data.is_active,setupDestination:redirectTo}));
