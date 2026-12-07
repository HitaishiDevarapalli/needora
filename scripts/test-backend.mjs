import assert from 'node:assert/strict';
import { randomUUID, createHmac } from 'node:crypto';
import nextEnvironment from '@next/env';
import { createClient } from '@supabase/supabase-js';

nextEnvironment.loadEnvConfig(process.cwd());
const baseUrl = process.env.TEST_BASE_URL || 'http://localhost:3100';
const database = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const createdUsers = [];
const uploads=[];
const webhookIds=[];

async function request(path, options = {}, jar = new Map()) {
  const response = await fetch(baseUrl + path, {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      cookie: [...jar].map(([key, value]) => `${key}=${value}`).join('; '),
      ...options.headers,
    },
  });
  for (const cookie of response.headers.getSetCookie()) {
    const pair = cookie.split(';')[0];
    const separator = pair.indexOf('=');
    jar.set(pair.slice(0, separator), pair.slice(separator + 1));
  }
  return { response, body: await response.json() };
}

async function createUser() {
  const password = randomUUID() + 'aA1!';
  const email = `needora-integration-${randomUUID()}@example.com`;
  const { data, error } = await database.auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { full_name: 'Integration Test' },
  });
  if (error) throw error;
  createdUsers.push(data.user.id);
  return { id: data.user.id, email, password };
}

function totp(secret) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...secret.replace(/=+$/, '').toUpperCase()].map(char => alphabet.indexOf(char).toString(2).padStart(5, '0')).join('');
  const key = Buffer.from(bits.match(/.{8}/g).map(byte => parseInt(byte, 2)));
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const digest = createHmac('sha1', key).update(counter).digest();
  return String((digest.readUInt32BE(digest[19] & 15) & 0x7fffffff) % 1000000).padStart(6, '0');
}
async function main() {
  const anonymous = await request('/api/auth/me');
  assert.equal(anonymous.response.status, 401);
  assert.equal(anonymous.body.authenticated, false);
  assert.equal((await request('/api/cms', { method: 'POST', body: JSON.stringify({ action: 'publish' }) })).response.status, 401);
  assert.equal((await request('/api/cms?mode=draft')).response.status, 401);
  console.log('PASS anonymous identity and CMS writes are rejected');

  const { data: categories, error: categoryError } = await database.from('categories').select('id').eq('is_active', true);
  if (categoryError) throw categoryError;
  const categoryResult = await request('/api/categories');
  assert.equal(categoryResult.response.status, 200);
  assert.deepEqual(categoryResult.body.categories.map(row => row.id).sort(), categories.map(row => row.id).sort());
  console.log('PASS categories match the live Supabase records');

  const discovery = await request('/api/discovery');
  assert.equal(discovery.response.status, 200);
  assert.equal(discovery.body.dbConnected, true);
  console.log('PASS discovery reads the canonical schema');

  const user = await createUser();
  const jar = new Map();
  const login = await request('/api/auth/session', {
    method: 'POST', body: JSON.stringify({ mode: 'login', email: user.email, password: user.password }),
  }, jar);
  assert.equal(login.response.status, 200, JSON.stringify(login.body));
  assert.equal(login.body.session.userId, user.id);
  assert.deepEqual(login.body.session.roles, ['customer']);
  assert.ok(jar.has('needora_supabase_access'));
  console.log('PASS Supabase login establishes a server session and customer profile');

  const persistedSession = await request('/api/auth/session', {}, jar);
  assert.equal(persistedSession.body.session.userId, user.id);
  const profileUpdate = await request('/api/auth/profile', {
    method: 'PUT', body: JSON.stringify({ fullName: 'Integration Verified', state: 'Telangana' }),
  }, jar);
  assert.equal(profileUpdate.response.status, 200);
  const profile = await request('/api/auth/profile', {}, jar);
  assert.equal(profile.body.profile.full_name, 'Integration Verified');
  assert.equal(profile.body.profile.is_profile_completed, true);
  console.log('PASS server session persists and profile updates reach Supabase');

  const addressPayload = { label: 'Home', addressLine: 'Integration test street', locality: 'Test locality', city: 'Vijayawada', state: 'Andhra Pradesh', pincode: '520001', latitude: 16.5062, longitude: 80.648, isDefault: true };
  const address = await request('/api/account/data?resource=addresses', { method: 'POST', body: JSON.stringify(addressPayload) }, jar);
  assert.equal(address.response.status, 201, JSON.stringify(address.body));
  const addressTwo = await request('/api/account/data?resource=addresses', { method: 'POST', body: JSON.stringify({ ...addressPayload, label: 'Work' }) }, jar);
  assert.equal(addressTwo.response.status, 201, JSON.stringify(addressTwo.body));
  const addressList = await request('/api/account/data?resource=addresses', {}, jar);
  assert.equal(addressList.body.records.filter(row => row.is_default).length, 1);
  for (const [resource, payload] of [['feedback', { rating: 5, feedbackType: 'general', text: 'Integration feedback' }], ['tickets', { subject: 'Integration support', description: 'Temporary integration support request' }]]) {
    const result = await request('/api/account/data?resource=' + resource, { method: 'POST', body: JSON.stringify(payload) }, jar);
    assert.equal(result.response.status, 201, JSON.stringify(result.body));
    const listed = await request('/api/account/data?resource=' + resource, {}, jar);
    assert.equal(listed.body.records.length, 1);
  }
  console.log('PASS addresses, single default, feedback and support tickets persist');

  const privateForm=new FormData();privateForm.append('purpose','kyc');privateForm.append('file',new File([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO5QH1sAAAAASUVORK5CYII=','base64')],'verification.png',{type:'image/png'}));
  const privateUpload=await request('/api/media/upload',{method:'POST',body:privateForm},jar);
  assert.equal(privateUpload.response.status,201,JSON.stringify(privateUpload.body));
  assert.equal(privateUpload.body.url,null);
  uploads.push({bucket:privateUpload.body.bucket,path:privateUpload.body.storageKey});
  const manual=await request('/api/account/data?resource=addresses',{method:'POST',body:JSON.stringify({...addressPayload,latitude:null,longitude:null})},jar);
  assert.equal(manual.response.status,201,JSON.stringify(manual.body));
  for(const resource of ['categories','banners','offers','services','reviews','bookings','payments','subscriptions'])assert.equal((await request('/api/admin/manage?resource='+resource,{},jar)).response.status,401);
  console.log('PASS private KYC storage, manual address and admin management access guards');

  const retailerApplication = await request('/api/partners/apply', {
    method: 'POST', body: JSON.stringify({
      type: 'retailer', businessName: 'Integration Test Shop', ownerName: 'Integration Verified',
      phone: '9000000000', email: user.email, categoryName: 'Shopping',
      description: 'Temporary integration test shop', address: 'Test address',
      city: 'Vijayawada', pincode: '520001', latitude: 16.5062, longitude: 80.648,
      kycDocType: 'Test document', kycDocUrl: privateUpload.body.storageKey,
    }),
  }, jar);
  assert.equal(retailerApplication.response.status, 201, JSON.stringify(retailerApplication.body));
  const retailerId = retailerApplication.body.businessId;
  const forbiddenProduct = await request('/api/retailer/dashboard', {
    method: 'POST', body: JSON.stringify({ action: 'create_product', payload: { name: 'Unapproved product', sellingPrice: 50 } }),
  }, jar);
  assert.equal(forbiddenProduct.response.status, 403);
  const approval = await database.from('retailer_profiles').update({ kyc_status: 'approved' }).eq('id', retailerId);
  if (approval.error) throw approval.error;
  const productResult = await request('/api/retailer/dashboard', {
    method: 'POST', body: JSON.stringify({ action: 'create_product', payload: {
      name: 'Integration Product', brand: 'Integration', categorySlug: 'Shopping',
      sellingPrice: 50, originalPrice: 75, stockQuantity: 5, description: 'Temporary integration product',
    } }),
  }, jar);
  assert.equal(productResult.response.status, 200, JSON.stringify(productResult.body));
  const productId = productResult.body.product.id;
  const unpublishedCatalog = await request('/api/discovery');
  assert.ok(!unpublishedCatalog.body.products.some(product => product.id === productId));
  const publish = await database.from('products').update({ moderation_status: 'approved' }).eq('id', productId);
  if (publish.error) throw publish.error;
  const publishedCatalog = await request('/api/discovery');
  assert.ok(publishedCatalog.body.products.some(product => product.id === productId));
  const detail = await request('/api/catalog/product/' + productId);
  assert.equal(detail.response.status,200,JSON.stringify(detail.body));
  assert.equal(detail.body.product.name,'Integration Product');
  const branch = await request('/api/retailer/records',{method:'POST',body:JSON.stringify({branch_name:'Integration branch',address_line:'Test branch address',locality:'Test locality',city:'Vijayawada',state:'Andhra Pradesh',pincode:'520001',latitude:16.5062,longitude:80.648,contact_phone:'9000000000'})},jar);
  assert.equal(branch.response.status,201,JSON.stringify(branch.body));
  const records=await request('/api/retailer/records',{},jar);
  assert.equal(records.response.status,200,JSON.stringify(records.body));
  assert.equal(records.body.branches.length,1);
  const form=new FormData();form.append('file',new File([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO5QH1sAAAAASUVORK5CYII=','base64')],'integration.png',{type:'image/png'}));
  const upload=await request('/api/media/upload',{method:'POST',body:form},jar);
  assert.equal(upload.response.status,201,JSON.stringify(upload.body));
  try {assert.equal((await fetch(upload.body.url)).status,200);} finally {await request('/api/media/upload',{method:'DELETE',body:JSON.stringify({bucket:upload.body.bucket,storageKey:upload.body.storageKey})},jar);}
  const signing=await request('/api/media/sign',{method:'POST',body:JSON.stringify({mimeType:'image/png',size:68})},jar);
  assert.equal(signing.response.status,200,'Signed upload authorization failed.');
  const publicStorage=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  try{
    const signedUpload=await publicStorage.storage.from(signing.body.bucket).uploadToSignedUrl(signing.body.storageKey,signing.body.token,Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO5QH1sAAAAASUVORK5CYII=','base64'),{contentType:'image/png'});
    assert.equal(signedUpload.error,null,signedUpload.error?.message);
  }finally{await request('/api/media/upload',{method:'DELETE',body:JSON.stringify({bucket:signing.body.bucket,storageKey:signing.body.storageKey})},jar);}
  const branchEdit=await request('/api/retailer/records',{method:'PUT',body:JSON.stringify({...records.body.branches[0],branch_name:'Updated integration branch',latitude:16.5062,longitude:80.648,is_active:false})},jar);assert.equal(branchEdit.response.status,200,JSON.stringify(branchEdit.body));
  assert.equal((await request('/api/retailer/records',{},jar)).body.branches[0].is_active,false);
  console.log('PASS retailer approval, product details, branches and direct signed Storage upload');

  const addCart = await request('/api/cart', {
    method: 'POST', body: JSON.stringify({ action: 'add', productId, quantity: 2 }),
  }, jar);
  assert.equal(addCart.response.status, 200, JSON.stringify(addCart.body));
  const basket = await request('/api/cart', {}, jar);
  assert.equal(basket.body.items[0].productId, productId);
  assert.equal(basket.body.items[0].quantity, 2);
  const checkoutBody = {
    customerName: 'Integration Verified', customerPhone: '9000000000',
    deliveryAddress: 'Temporary test address', city: 'Vijayawada', paymentMethod: 'in_store_pickup',
    idempotencyKey: randomUUID(), items: [{ productId, quantity: 2, price: 1 }],
  };
  const checkout = await request('/api/orders', { method: 'POST', body: JSON.stringify(checkoutBody) }, jar);
  assert.equal(checkout.response.status, 200, JSON.stringify(checkout.body));
  assert.equal(checkout.body.orders[0].totalAmount, 100);
  const retry = await request('/api/orders', { method: 'POST', body: JSON.stringify(checkoutBody) }, jar);
  assert.equal(retry.response.status, 200, JSON.stringify(retry.body));
  assert.equal(retry.body.orders[0].id, checkout.body.orders[0].id);
  const raced = await Promise.all([1, 2].map(() =>
    request('/api/orders', { method: 'POST', body: JSON.stringify({ ...checkoutBody, idempotencyKey: randomUUID() }) }, jar)));
  assert.equal(raced.filter(result => result.response.status === 200).length, 1);
  assert.equal(raced.filter(result => result.response.status === 400).length, 1);
  const successfulRace = raced.find(result => result.response.status === 200);
  const orderIds = [checkout.body.orders[0].id, successfulRace.body.orders[0].id];
  for (const orderId of orderIds) {
    const cancellations = await Promise.all([1, 2].map(() => request('/api/orders', {
      method: 'PATCH', body: JSON.stringify({ orderId, status: 'cancelled' }),
    }, jar)));
    assert.ok(cancellations.every(result => result.response.status === 200));
  }
  const stock = await database.from('products').select('stock_qty').eq('id', productId).single();
  assert.equal(stock.data.stock_qty, 5);
  const emptiedCart = await request('/api/cart', {}, jar);
  assert.equal(emptiedCart.body.items.length, 0);
  console.log('PASS atomic checkout, server prices, retry deduplication, stock races and single cancellation restock');


  const canonical=await database.from('products').select('slug').eq('id',productId).single();
  assert.ok(canonical.data.slug.endsWith(productId.replaceAll('-','')));
  assert.equal((await request('/api/catalog/product/'+canonical.data.slug)).response.status,200);
  const redirect=await fetch(baseUrl+'/products/'+productId,{redirect:'manual'});
  assert.equal(redirect.status,308);assert.ok(redirect.headers.get('location').endsWith('/products/'+canonical.data.slug));
  for(const route of ['/products/not-a-real-product','/services/not-a-real-service','/businesses/not-a-real-shop'])assert.equal((await fetch(baseUrl+route)).status,404);
  if(process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_')){
    const online=await request('/api/orders',{method:'POST',body:JSON.stringify({...checkoutBody,paymentMethod:'card',idempotencyKey:randomUUID(),items:[{productId,quantity:1,price:1}]})},jar);
    assert.equal(online.response.status,200,JSON.stringify(online.body));
    const paymentInput={orderIds:[online.body.orders[0].id],requestKey:randomUUID()};
    const payment=await request('/api/payments/create',{method:'POST',body:JSON.stringify(paymentInput)},jar);
    assert.equal(payment.response.status,200,JSON.stringify(payment.body));assert.equal(payment.body.amount,5000);assert.equal(payment.body.mode,'test');assert.match(payment.body.gatewayOrderId,/^order_/);
    const duplicate=await request('/api/payments/create',{method:'POST',body:JSON.stringify({...paymentInput,requestKey:randomUUID()})},jar);
    assert.equal(duplicate.body.id,payment.body.id);
    const forged=await request('/api/payments/verify',{method:'POST',body:JSON.stringify({paymentRecordId:payment.body.id,razorpay_payment_id:'pay_forged',razorpay_signature:'0'.repeat(64)})},jar);
    assert.equal(forged.response.status,400);
    const stillUnpaid=await database.from('orders').select('payment_status').eq('id',online.body.orders[0].id).single();assert.equal(stillUnpaid.data.payment_status,'pending');
    await request('/api/orders',{method:'PATCH',body:JSON.stringify({orderId:online.body.orders[0].id,status:'cancelled'})},jar);
    console.log('PASS Razorpay test order, server amount, retry reuse and forged callback rejection (no charge)');
  }
  if(process.env.RAZORPAY_WEBHOOK_SECRET){
    const eventId='needora-test-'+randomUUID();webhookIds.push(eventId);const payload=JSON.stringify({event:'needora.integration',payload:{}});const signature=createHmac('sha256',process.env.RAZORPAY_WEBHOOK_SECRET).update(payload).digest('hex');
    const bad=await request('/api/webhooks/razorpay',{method:'POST',headers:{'x-razorpay-signature':'0'.repeat(64),'x-razorpay-event-id':eventId},body:payload});assert.equal(bad.response.status,401);
    const valid=await request('/api/webhooks/razorpay',{method:'POST',headers:{'x-razorpay-signature':signature,'x-razorpay-event-id':eventId},body:payload});assert.equal(valid.response.status,200,JSON.stringify(valid.body));assert.equal(valid.body.duplicate,false);
    const repeated=await request('/api/webhooks/razorpay',{method:'POST',headers:{'x-razorpay-signature':signature,'x-razorpay-event-id':eventId},body:payload});assert.equal(repeated.body.duplicate,true);
    console.log('PASS webhook signature validation, persistence and repeated-delivery deduplication');
  }

  const providerApplication = await request('/api/partners/apply', {
    method: 'POST', body: JSON.stringify({
      type: 'service', kycDocUrl:privateUpload.body.storageKey, providerName: 'Integration Provider', contactPerson: 'Integration Verified',
      phone: '9000000000', email: user.email, serviceCategories: ['Repairs'], skills: ['Repairs'],
      description: 'Temporary integration provider', serviceLocations: ['Test locality'],
      city: 'Vijayawada', pincode: '520001', workingHours: '09:00 - 17:00', latitude: 16.5062, longitude: 80.648,
    }),
  }, jar);
  assert.equal(providerApplication.response.status, 201, JSON.stringify(providerApplication.body));
  const providerId = providerApplication.body.businessId;
  const providerApproval = await database.from('service_provider_profiles').update({ approval_status: 'active' }).eq('id', providerId);
  if (providerApproval.error) throw providerApproval.error;
  const providerDashboard = await request('/api/service-partner/dashboard', {}, jar);
  assert.equal(providerDashboard.response.status, 200, JSON.stringify(providerDashboard.body));
  assert.equal(providerDashboard.body.profile.id, providerId);
  console.log('PASS provider application, server approval and portal reads');

  const post = await request('/api/posts', { method: 'POST', body: JSON.stringify({ content: 'Temporary integration announcement', authorName: 'Forged Author' }) }, jar);
  assert.equal(post.response.status, 201, JSON.stringify(post.body));
  assert.equal(post.body.post.authorName, 'Integration Verified');
  const postId = post.body.post.id;
  const like = await request('/api/posts/' + postId + '/like', { method: 'POST', body: JSON.stringify({ userId: randomUUID() }) }, jar);
  assert.equal(like.response.status, 200, JSON.stringify(like.body));
  assert.equal(like.body.userId, user.id);
  const comment = await request('/api/posts/' + postId + '/comments', { method: 'POST', body: JSON.stringify({ text: 'Integration comment' }) }, jar);
  assert.equal(comment.response.status, 201, JSON.stringify(comment.body));
  for (let i = 0; i < 2; i++) {
    const saved = await request('/api/account/saved', { method: 'POST', body: JSON.stringify({ action: 'save', entityType: 'post', entityId: postId, value: true }) }, jar);
    assert.equal(saved.response.status, 200, JSON.stringify(saved.body));
  }
  const saved = await request('/api/account/data?resource=saved', {}, jar);
  assert.equal(saved.body.records.filter(row => row.entity_id === postId).length, 1);
  const publicPosts=await request('/api/posts');
  assert.equal(publicPosts.response.status,200,JSON.stringify(publicPosts.body));
  assert.ok(publicPosts.body.data.some(row=>row.id===postId));
  console.log('PASS community posts, public feed, authenticated reactions, comments and saved items');
  const rate = await request('/api/sync/provider', { method: 'POST', body: JSON.stringify({ action: 'upsert_rate_card', payload: { service_name: 'Integration inspection', category: 'Repairs', price_inr: 150 } }) }, jar);
  assert.equal(rate.response.status, 200, JSON.stringify(rate.body));
  const servicePublish = await database.from('services').update({ moderation_status: 'approved' }).eq('id', rate.body.service.id);
  if (servicePublish.error) throw servicePublish.error;
  const appointment = await request('/api/sync/customer', { method: 'POST', body: JSON.stringify({ action: 'book_appointment', payload: { provider_id: providerId, service_id: rate.body.service.id, appointment_date: new Date(Date.now() + 86400000).toISOString().slice(0, 10), time_slot: '10:00 AM - 12:00 PM', customer_name: 'Integration Verified', customer_phone: '9000000000', service_address: 'Temporary integration address', service_latitude: 16.5062, service_longitude: 80.648 } }) }, jar);
  assert.equal(appointment.response.status, 201, JSON.stringify(appointment.body));
  const leads = await database.from('provider_leads').select('id').eq('provider_id', providerId);
  assert.equal(leads.data.length, 1);
  const deletionGuard = await request('/api/account/data?resource=profile', { method: 'DELETE', body: JSON.stringify({ confirmation: 'DELETE' }) }, jar);
  assert.equal(deletionGuard.response.status, 400, JSON.stringify(deletionGuard.body));
  assert.match(deletionGuard.body.error, /active orders and appointments/);
  const appointments=await request('/api/appointments',{},jar);
  assert.equal(appointments.response.status,200,JSON.stringify(appointments.body));
  assert.ok(appointments.body.appointments.some(row=>row.id===appointment.body.appointment.id));
  const cancellation=await request('/api/appointments',{method:'PATCH',body:JSON.stringify({id:appointment.body.appointment.id})},jar);
  assert.equal(cancellation.response.status,200,JSON.stringify(cancellation.body));
  console.log('PASS service rates, atomic booking, cancellation and deletion safeguard');
  const date=new Date(Date.now()+172800000).toISOString().slice(0,10);const slot='10:00 AM - 12:00 PM';
  const close=await request('/api/availability',{method:'POST',body:JSON.stringify({date,slot,available:false})},jar);assert.equal(close.response.status,200,JSON.stringify(close.body));
  const unavailable=await request('/api/availability?providerId='+providerId+'&date='+date);assert.equal(unavailable.body.slots.find(row=>row.label===slot).available,false);
  const bookingInput={action:'book_appointment',payload:{provider_id:providerId,service_id:rate.body.service.id,appointment_date:date,time_slot:slot,customer_name:'Integration Verified',customer_phone:'9000000000',service_address:'Manual test address',service_latitude:null,service_longitude:null}};
  const blocked=await request('/api/sync/customer',{method:'POST',body:JSON.stringify(bookingInput)},jar);assert.equal(blocked.response.status,400,JSON.stringify(blocked.body));
  assert.equal((await request('/api/availability',{method:'POST',body:JSON.stringify({date,slot,available:true})},jar)).response.status,200);
  const booked=await request('/api/sync/customer',{method:'POST',body:JSON.stringify(bookingInput)},jar);assert.equal(booked.response.status,201,JSON.stringify(booked.body));const bookedId=booked.body.appointment.id;
  const conflict=await request('/api/sync/customer',{method:'POST',body:JSON.stringify(bookingInput)},jar);assert.equal(conflict.response.status,400);
  const earlyReview=await request('/api/reviews',{method:'POST',body:JSON.stringify({appointmentId:bookedId,rating:5,text:'Verified service test review'})},jar);assert.equal(earlyReview.response.status,403);
  const rescheduled=await request('/api/appointments',{method:'PATCH',body:JSON.stringify({id:bookedId,action:'reschedule',date:new Date(Date.now()+259200000).toISOString().slice(0,10),slot})},jar);assert.equal(rescheduled.response.status,200,JSON.stringify(rescheduled.body));
  for(const status of ['confirmed','en_route','in_progress','completed']){const changed=await request('/api/sync/provider',{method:'POST',body:JSON.stringify({action:'update_appointment_status',payload:{appointment_id:bookedId,status}})},jar);assert.equal(changed.response.status,200,JSON.stringify(changed.body));}
  const collected=await request('/api/sync/provider',{method:'POST',body:JSON.stringify({action:'record_appointment_payment',payload:{appointment_id:bookedId,amount:250}})},jar);assert.equal(collected.response.status,200,JSON.stringify(collected.body));
  const review=await request('/api/reviews',{method:'POST',body:JSON.stringify({appointmentId:bookedId,rating:5,text:'Verified service test review'})},jar);assert.equal(review.response.status,201,JSON.stringify(review.body));
  const hidden=await request('/api/reviews?kind=provider&entityId='+providerId);assert.ok(!hidden.body.reviews.some(row=>row.id===review.body.id));
  const ownReview=await request('/api/reviews?mine=true&appointmentId='+bookedId,{},jar);assert.equal(ownReview.body.review.id,review.body.id);
  const editReview=await request('/api/reviews',{method:'PATCH',body:JSON.stringify({id:review.body.id,kind:'service',rating:4,text:'Updated verified test review'})},jar);assert.equal(editReview.response.status,200,JSON.stringify(editReview.body));
  const deleteReview=await request('/api/reviews',{method:'DELETE',body:JSON.stringify({id:review.body.id,kind:'service'})},jar);assert.equal(deleteReview.response.status,200,JSON.stringify(deleteReview.body));
  const editedAddress=await request('/api/account/data?resource=addresses',{method:'POST',body:JSON.stringify({...addressPayload,id:manual.body.records[0].id,addressLine:'Updated manual test address',latitude:null,longitude:null})},jar);assert.equal(editedAddress.response.status,201,JSON.stringify(editedAddress.body));
  const chat=await request('/api/dora/chat',{method:'POST',body:JSON.stringify({message:'AC repair',language:'en',city:'Vijayawada'})},jar);assert.equal(chat.response.status,200,JSON.stringify(chat.body));assert.ok(chat.body.conversationId,'Authenticated conversation was not saved.');
  const savedChats=await request('/api/dora/conversations',{},jar);assert.equal(savedChats.response.status,200,JSON.stringify(savedChats.body));assert.equal(savedChats.body.conversations.find(row=>row.id===chat.body.conversationId).messages.length,2);
  const renameChat=await request('/api/dora/conversations',{method:'PATCH',body:JSON.stringify({id:chat.body.conversationId,title:'Updated test conversation'})},jar);assert.equal(renameChat.response.status,200,JSON.stringify(renameChat.body));
  const deleteChat=await request('/api/dora/conversations',{method:'PATCH',body:JSON.stringify({id:chat.body.conversationId,deleted:true})},jar);assert.equal(deleteChat.response.status,200,JSON.stringify(deleteChat.body));assert.ok(!(await request('/api/dora/conversations',{},jar)).body.conversations.some(row=>row.id===chat.body.conversationId));
  console.log('PASS branch editing, manual address editing, review editing/deletion and authenticated chat history CRUD');
  const history=await database.from('appointment_status_logs').select('id').eq('appointment_id',bookedId);assert.ok(history.data.length>=7);
  console.log('PASS closed-slot guard, double-booking guard, manual booking, rescheduling, status history, collection and purchase-only reviews');

  const other = await createUser();
  const { error: notificationError } = await database.from('notifications').insert([
    { user_id: user.id, title: 'Owned test notice', message: 'Integration check' },
    { user_id: other.id, title: 'Other user test notice', message: 'Integration check' },
  ]);
  if (notificationError) throw notificationError;
  const notifications = await request(`/api/notifications?userId=${other.id}`, {}, jar);
  assert.equal(notifications.response.status, 200);
  assert.ok(notifications.body.notifications.some(notice => notice.title === 'Owned test notice'));
  assert.ok(!notifications.body.notifications.some(notice => notice.title === 'Other user test notice'));
  await request('/api/notifications', { method: 'PATCH', body: '{}' }, jar);
  const { data: unreadOther } = await database.from('notifications').select('is_read').eq('user_id', other.id).single();
  assert.equal(unreadOther.is_read, false);
  console.log('PASS notification reads and writes stay scoped to the authenticated user');

  const admin = await request('/api/admin/auth', {}, jar);
  assert.equal(admin.body.authenticated, false);
  console.log('PASS customer account has no admin access');

  const enrollment = await request('/api/auth/mfa', { method: 'POST', body: JSON.stringify({ action: 'setup', userId: other.id }) }, jar);
  assert.equal(enrollment.response.status, 200, JSON.stringify(enrollment.body));
  const verification = await request('/api/auth/mfa', { method: 'POST', body: JSON.stringify({ action: 'verify', factorId: enrollment.body.factorId, code: totp(enrollment.body.secret), secret: 'FORGED' }) }, jar);
  assert.equal(verification.response.status, 200, JSON.stringify(verification.body));
  assert.equal(verification.body.aal, 'aal2');
  await request('/api/auth/session', { method: 'DELETE' }, jar);
  const secondLogin = await request('/api/auth/session', { method: 'POST', body: JSON.stringify({ mode: 'login', email: user.email, password: user.password }) }, jar);
  assert.equal(secondLogin.body.mfaRequired, true, JSON.stringify(secondLogin.body));
  const recoveryGate=await request('/api/auth/password',{method:'POST',body:JSON.stringify({password:randomUUID()+'Secure1!'})},jar);
  assert.equal(recoveryGate.response.status,401);
  const mfaGate = await request('/api/notifications', {}, jar);
  assert.equal(mfaGate.response.status, 401);
  console.log('PASS native authenticator enrollment, verification and protected-route MFA gate');
  await request('/api/auth/session', { method: 'DELETE' }, jar);
  const logout = await request('/api/auth/me', {}, jar);
  assert.equal(logout.response.status, 401);
  console.log('PASS logout clears the server session');
}

try {
  await main();
} catch (error) {
  console.error('FAIL', error.message);
  process.exitCode = 1;
} finally {
  for(const upload of uploads)await database.storage.from(upload.bucket).remove([upload.path]);
  for(const eventId of webhookIds)await database.from('payment_webhook_events').delete().eq('razorpay_event_id',eventId);
  for (const id of createdUsers) {
    // Only records created by this run are eligible for cleanup.
    await database.from('payments').delete().eq('customer_id',id);
    await database.from('orders').delete().eq('customer_id', id);
    await database.from('notifications').delete().eq('user_id', id);
    const { error } = await database.auth.admin.deleteUser(id);
    if (error) {
      console.error('Temporary test account cleanup failed', id, error.message);
      process.exitCode = 1;
    }
  }
}
