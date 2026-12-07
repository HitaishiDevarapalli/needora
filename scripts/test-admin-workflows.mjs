import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import nextEnvironment from '@next/env';
import {createClient} from '@supabase/supabase-js';
nextEnvironment.loadEnvConfig(process.cwd());
if(!process.argv.includes('--allow-temporary-admin-fixture'))throw new Error('Explicit approval for temporary production admin-role fixtures is required.');
const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const base=process.env.TEST_BASE_URL||'http://localhost:3100';
const jar=new Map();const created=[];let userId;let adminId;
async function request(path,body){const response=await fetch(base+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',cookie:[...jar].map(([key,value])=>key+'='+value).join('; ')},...(body?{body:JSON.stringify(body)}:{})});for(const cookie of response.headers.getSetCookie()){const pair=cookie.split(';')[0];jar.set(pair.slice(0,pair.indexOf('=')),pair.slice(pair.indexOf('=')+1));}return {status:response.status,body:await response.json()};}
async function role(value){const result=await db.from('admin_users').update({role_key:value}).eq('id',adminId);if(result.error)throw result.error;}
async function create(resource,values,type){const result=await request('/api/admin/manage?resource='+resource+(type?'&type='+type:''),{values});assert.equal(result.status,200,JSON.stringify(result.body));created.push({table:resource==='banners'?'cms_banners':resource==='offers'?'coupons_offers':'categories',id:result.body.id});return result.body.id;}
try{
 const email='needora-admin-test-'+randomUUID()+'@example.com';const password=randomUUID()+'Aa1!';
 const user=await db.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{full_name:'Temporary Admin Regression'}});if(user.error)throw user.error;userId=user.data.user.id;
 assert.equal((await request('/api/auth/session',{mode:'login',email,password})).status,200);
 const admin=await db.from('admin_users').insert({user_id:userId,corporate_email:email,full_name:'Temporary Admin Regression',role_key:'admin'}).select('id').single();if(admin.error)throw admin.error;adminId=admin.data.id;
 for(const resource of ['categories','banners','offers','services','reviews','bookings','payments','subscriptions']){const result=await request('/api/admin/manage?resource='+resource);assert.equal(result.status,200,resource+': '+JSON.stringify(result.body));}
 console.log('PASS admin management and ledger routes load actual tables');
 const slug='integration-'+randomUUID();const category={name:'Temporary regression category',slug,category_type:'product',display_order:999,is_active:true};
 const categoryId=await create('categories',category,'product');
 assert.ok((await request('/api/categories')).body.categories.some(row=>row.id===categoryId));
 const duplicate=await request('/api/admin/manage?resource=categories',{values:category});assert.equal(duplicate.status,409,JSON.stringify(duplicate.body));
 const edited=await request('/api/admin/manage?resource=categories',{id:categoryId,values:{...category,name:'Updated regression category'}});assert.equal(edited.status,200,JSON.stringify(edited.body));
 assert.equal((await request('/api/categories')).body.categories.find(row=>row.id===categoryId).name,'Updated regression category');
 const banner={headline:'Temporary regression banner',subtext:'Disposable test content',image_url:'',cta_label:'Browse',cta_href:'/products',placement:'homepage_promo',is_active:true};const bannerId=await create('banners',banner);
 const offer={code:'TEST'+randomUUID().replaceAll('-','').slice(0,16).toUpperCase(),title:'Temporary regression offer',discount_type:'percentage',discount_value:5,min_order_inr:100,valid_until:new Date(Date.now()+3600000).toISOString(),is_active:true};const offerId=await create('offers',offer);
 const promotions=await request('/api/marketplace/promotions');assert.ok(promotions.body.banners.some(row=>row.id===bannerId));assert.ok(promotions.body.offers.some(row=>row.id===offerId));
 assert.equal((await request('/api/admin/manage?resource=banners',{id:bannerId,values:{...banner,cta_href:'javascript:alert(1)'}})).status,400);
 for(const [resource,id,values] of [['categories',categoryId,category],['banners',bannerId,banner],['offers',offerId,offer]])assert.equal((await request('/api/admin/manage?resource='+resource,{id,values:{...values,is_active:false}})).status,200);
 const hidden=await request('/api/marketplace/promotions');assert.ok(!hidden.body.banners.some(row=>row.id===bannerId));assert.ok(!hidden.body.offers.some(row=>row.id===offerId));assert.ok(!(await request('/api/categories')).body.categories.some(row=>row.id===categoryId));
 const audit=await db.from('admin_audit_logs').select('id').eq('admin_id',adminId);assert.ok(audit.data.length>=7);
 console.log('PASS category create/edit/duplicate/deactivate, banner and offer publication, unsafe link rejection and atomic audit logs');
 await role('content_manager');assert.equal((await request('/api/admin/manage?resource=banners')).status,200);assert.equal((await request('/api/admin/manage?resource=payments')).status,403);assert.equal((await request('/api/admin/manage?resource=reviews')).status,403);
 const contentDashboard=await request('/api/admin/dashboard?module=shops');assert.equal(contentDashboard.status,200);assert.ok(contentDashboard.body.shops.every(row=>!row.documentUrl));assert.equal(contentDashboard.body.kycQueue.length,0);
 await role('moderator');assert.equal((await request('/api/admin/manage?resource=reviews')).status,200);assert.equal((await request('/api/admin/manage?resource=services')).status,200);assert.equal((await request('/api/admin/manage?resource=offers')).status,403);assert.equal((await request('/api/admin/manage?resource=payments')).status,403);
 await role('verification_manager');assert.equal((await request('/api/admin/manage?resource=payments')).status,403);assert.equal((await request('/api/admin/manage?resource=categories')).status,403);
 console.log('PASS content, moderation and verification role boundaries; KYC files withheld from content managers');
}catch(error){console.error('FAIL',error.message);process.exitCode=1;}finally{
 for(const row of created){const result=await db.from(row.table).delete().eq('id',row.id);if(result.error){console.error('Fixture cleanup failed:',row.table);process.exitCode=1;}}
 if(adminId){
  const revoke=await db.from('admin_users').update({is_active:false}).eq('id',adminId);if(revoke.error){console.error('Fixture privilege revocation failed.');process.exitCode=1;}
  // The canonical database deliberately makes audit logs immutable and their admin FK restrictive.
  // Preserve that history; never disable audit triggers to remove a test account.
  if(userId){const profile=await db.from('customers').update({is_active:false,is_deleted:true,deleted_at:new Date().toISOString()}).eq('id',userId);const banned=await db.auth.admin.updateUserById(userId,{ban_duration:'876000h'});if(profile.error||banned.error){console.error('Fixture account disable failed.');process.exitCode=1;}else console.log('CLEANUP published fixtures removed; temporary administrator disabled and banned; immutable audit history retained.');}
 }else if(userId){const result=await db.auth.admin.deleteUser(userId);if(result.error){console.error('Fixture account cleanup failed.');process.exitCode=1;}}
}
