import env from '@next/env';import {createClient} from '@supabase/supabase-js';
env.loadEnvConfig(process.cwd());const database=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const users=await database.auth.admin.listUsers({page:1,perPage:1000});if(users.error)throw users.error;
const disposable=users.data.users.filter(user=>user.email?.startsWith('needora-integration-')&&user.email.endsWith('@example.com')&&user.user_metadata.full_name==='Integration Test');
for(const user of disposable){
 for(const [table,key] of [['orders','customer_id'],['notifications','user_id'],['admin_users','user_id']]){const result=await database.from(table).delete().eq(key,user.id);if(result.error)throw result.error;}
 const result=await database.auth.admin.deleteUser(user.id);if(result.error)throw result.error;
}
console.log(JSON.stringify({leftoverTestAccountsRemoved:disposable.length}));
