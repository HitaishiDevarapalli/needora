import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import env from '@next/env';
import {createClient} from '@supabase/supabase-js';
env.loadEnvConfig(process.cwd());
const base=process.env.TEST_BASE_URL||'http://localhost:3100';
const options={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
const database=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,options);
const client=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),options);
const email='needora-integration-'+randomUUID()+'@example.com';
const password=' '+randomUUID()+'aA1! ';
let userId;
const jar=new Map();
async function request(path,body){const response=await fetch(base+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',cookie:[...jar].map(([k,v])=>k+'='+v).join('; ')},...(body?{body:JSON.stringify(body)}:{})});const cookies=response.headers.getSetCookie();for(const cookie of cookies){const pair=cookie.split(';')[0];jar.set(pair.slice(0,pair.indexOf('=')),pair.slice(pair.indexOf('=')+1));}return{response,data:await response.json(),cookies};}
try{
 const generated=await database.auth.admin.generateLink({type:'signup',email,password,options:{redirectTo:'https://needora-theta.vercel.app/auth/callback',data:{full_name:'Confirmation Integration'}}});if(generated.error)throw generated.error;userId=generated.data.user.id;
 assert.equal(Boolean(generated.data.user.email_confirmed_at),false);
 const before=await request('/api/auth/login',{email,password});assert.equal(before.data.confirmationRequired,true);assert.equal(jar.has('needora_supabase_access'),false);
 console.log('PASS unconfirmed login requests native email confirmation without creating a session');
 const confirmation=await client.auth.verifyOtp({token_hash:generated.data.properties.hashed_token,type:'signup'});if(confirmation.error)throw confirmation.error;assert.ok(confirmation.data.user.email_confirmed_at);
 const bridge=await request('/api/auth/session',{accessToken:confirmation.data.session.access_token,refreshToken:confirmation.data.session.refresh_token,rememberMe:false});assert.equal(bridge.response.status,200);assert.equal(bridge.data.session.emailVerified,true);assert.equal(bridge.data.session.userId,userId);assert.ok(bridge.cookies.some(cookie=>cookie.startsWith('needora_supabase_access=')&&cookie.includes('HttpOnly')&&!cookie.includes('Max-Age')));
 assert.equal((await request('/api/auth/session')).data.session.emailVerified,true);
 console.log('PASS native verification creates the verified account and HTTP-only session cookies');
 const after=await request('/api/auth/login',{email,password,rememberMe:true});assert.equal(after.data.authenticated,true);assert.notEqual(after.data.confirmationRequired,true);assert.ok(after.cookies.some(cookie=>cookie.startsWith('needora_supabase_refresh=')&&cookie.includes('Max-Age=')));
 const changedPassword=randomUUID()+'Secure1!';const changed=await request('/api/auth/password',{password:changedPassword});assert.equal(changed.response.status,200);assert.equal(changed.data.updated,true);assert.equal((await request('/api/auth/login',{email,password:changedPassword})).data.authenticated,true);
 assert.equal((await request('/api/admin/auth',{email,password:changedPassword})).response.status,403);
 console.log('PASS confirmed login preserves whitespace and remember-me; customer access to admin is denied');
 const replay=await client.auth.verifyOtp({token_hash:generated.data.properties.hashed_token,type:'signup'});assert.ok(replay.error);
 assert.equal((await request('/api/auth/resend',{email:'invalid'})).response.status,400);
 console.log('PASS consumed links cannot be reused and invalid resend requests are rejected');
}finally{
 if(userId){await database.from('customers').delete().eq('id',userId);const result=await database.auth.admin.deleteUser(userId);if(result.error)throw result.error;}
}
