import 'server-only';
import {createHmac,timingSafeEqual} from 'crypto';
import {accountTransaction,paymentReconciliationTransaction} from '@/lib/supabase/transactions';
import {getSupabaseServiceClient} from '@/lib/supabase/server';

export function paymentConfiguration(){return {configured:Boolean(process.env.RAZORPAY_KEY_ID&&process.env.RAZORPAY_KEY_SECRET&&process.env.RAZORPAY_WEBHOOK_SECRET),mode:process.env.RAZORPAY_KEY_ID?.startsWith('rzp_test_')?'test':'live'};}
export function matchesSignature(message:string,signature:string,secret:string){
 const expected=createHmac('sha256',secret).update(message).digest('hex');
 return /^[a-f0-9]{64}$/i.test(signature)&&timingSafeEqual(Buffer.from(signature.toLowerCase()),Buffer.from(expected));
}
export async function razorpayRequest(path:string,method='GET',body?:unknown){
 const response=await fetch('https://api.razorpay.com/v1/'+path,{method,headers:{Authorization:'Basic '+Buffer.from(process.env.RAZORPAY_KEY_ID+':'+process.env.RAZORPAY_KEY_SECRET).toString('base64'),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw new Error('The payment provider could not complete this request. Please retry.');
 return response.json();
}
export async function createPayment(customerId:string,orderIds:string[],requestKey:string){
 return accountTransaction(customerId,async tx=>{
  const orders=await tx.$queryRaw<Array<{id:string;customer_id:string;total_inr:unknown;payment_status:string;order_status:string;payment_method:string}>>`SELECT id,customer_id,total_inr,payment_status,order_status,payment_method FROM public.orders WHERE id::text IN (SELECT jsonb_array_elements_text(${JSON.stringify(orderIds)}::jsonb)) ORDER BY id FOR UPDATE`;
  if(orders.length!==orderIds.length||orders.some(row=>row.customer_id!==customerId||row.order_status==='cancelled'||row.payment_method!=='card'))throw new Error('Select your active online-payment orders.');
  const existing=await tx.$queryRaw<Array<Record<string,any>>>`SELECT * FROM public.payments WHERE customer_id=${customerId}::uuid AND gateway='razorpay' AND (request_key=${requestKey}::uuid OR EXISTS(SELECT 1 FROM jsonb_array_elements_text(metadata->'orderIds') AS linked(id) WHERE linked.id IN (SELECT jsonb_array_elements_text(${JSON.stringify(orderIds)}::jsonb)))) ORDER BY created_at DESC LIMIT 1 FOR UPDATE`;
  const amount=Math.round(orders.reduce((sum,row)=>sum+Number(row.total_inr),0)*100);
  if(orders.every(row=>row.payment_status==='paid'))return {alreadyPaid:true,currency:'INR',amount,id:existing[0]?.id};
  if(orders.some(row=>row.payment_status==='paid'))throw new Error('Choose only unpaid orders.');
  if(existing[0]&&JSON.stringify(existing[0].metadata.orderIds)!==JSON.stringify([...orderIds].sort()))return {requiresCombinedCheckout:true,orderIds:existing[0].metadata.orderIds,amount:existing[0].metadata.expectedAmountPaise,currency:'INR'};
  if(existing[0])return {id:existing[0].id,gatewayOrderId:existing[0].gateway_order_id,amount,alreadyPaid:existing[0].status==='captured',currency:'INR'};
  if(orders.some(row=>row.payment_status==='paid'))throw new Error('An order in this checkout is already paid.');
  const gateway=amount>0?await razorpayRequest('orders','POST',{amount,currency:'INR',receipt:'nd_'+requestKey.replaceAll('-',''),notes:{needora_request_key:requestKey}}):null;
  const metadata={orderIds:[...orderIds].sort(),currency:'INR',expectedAmountPaise:amount};
  const rows=await tx.$queryRaw<Array<{id:string}>>`INSERT INTO public.payments(order_id,customer_id,gateway,gateway_order_id,amount_inr,status,request_key,metadata) VALUES(${orders[0].id}::uuid,${customerId}::uuid,'razorpay',${gateway?.id||null},${amount/100},${amount?'created':'captured'},${requestKey}::uuid,${JSON.stringify(metadata)}::jsonb) RETURNING id`;
  if(!amount)await tx.$executeRaw`UPDATE public.orders SET payment_status='paid',updated_at=now() WHERE id::text IN (SELECT jsonb_array_elements_text(${JSON.stringify(orderIds)}::jsonb)) AND customer_id=${customerId}::uuid`;
  return {id:rows[0].id,gatewayOrderId:gateway?.id,amount,alreadyPaid:amount===0,currency:'INR'};
 });
}
export async function reconcilePayment(paymentId:string,expectedCustomerId?:string,allowCapture=false){
 if(!/^pay_[A-Za-z0-9]+$/.test(paymentId))throw new Error('Invalid payment reference.');
 let gateway=await razorpayRequest('payments/'+paymentId);
 const db=getSupabaseServiceClient();if(!db)throw new Error('Payment records unavailable.');
 const found=await db.from('payments').select('id,customer_id,gateway_order_id,amount_inr,metadata,status').eq('gateway_order_id',gateway.order_id).maybeSingle();
 if(found.error)throw new Error('Payment records unavailable.');
 if(!found.data&&!expectedCustomerId)return {paid:false,status:'ignored'};
 if(!found.data||expectedCustomerId&&found.data.customer_id!==expectedCustomerId)throw new Error('Payment does not belong to this checkout.');
 const payment=found.data;
 if(gateway.currency!=='INR'||gateway.amount!==Math.round(Number(payment.amount_inr)*100))throw new Error('Payment amount does not match the server total.');
 if(gateway.status==='authorized'&&allowCapture)gateway=await razorpayRequest('payments/'+paymentId+'/capture','POST',{amount:gateway.amount,currency:'INR'});
 return paymentReconciliationTransaction(payment.customer_id,async tx=>{
  const current=await tx.$queryRaw<Array<Record<string,any>>>`SELECT * FROM public.payments WHERE id=${payment.id}::uuid FOR UPDATE`;
  const row=current[0];if(!row)throw new Error('Payment unavailable.');
  if(row.status==='refunded')return {paid:false,status:'refunded'};
  const status=gateway.status==='captured'?(gateway.amount_refunded>=gateway.amount?'refunded':'captured'):gateway.status==='refunded'?'refunded':gateway.status==='failed'?'failed':'authorized';
  if(['captured','refunded'].includes(row.status)&&!['captured','refunded'].includes(status))return {paid:true,status:row.status};
  const metadata={...row.metadata,method:gateway.method,refundedAmountPaise:gateway.amount_refunded||0};
  await tx.$executeRaw`UPDATE public.payments SET gateway_payment_id=${paymentId},status=${status},metadata=${JSON.stringify(metadata)}::jsonb WHERE id=${payment.id}::uuid`;
  if(['captured','refunded','failed'].includes(status)){
   const orderStatus=status==='captured'?'paid':status==='refunded'?'refunded':'failed';
   await tx.$executeRaw`UPDATE public.orders SET payment_status=${orderStatus},updated_at=now() WHERE customer_id=${payment.customer_id}::uuid AND id::text IN (SELECT jsonb_array_elements_text(${JSON.stringify(row.metadata.orderIds)}::jsonb))`;
   if(row.status!==status){
    const note=status==='captured'?'Online payment verified by Razorpay':status==='refunded'?'Full refund confirmed by Razorpay':'Online payment failed';
    await tx.$executeRaw`INSERT INTO public.order_status_logs(order_id,previous_status,new_status,note) SELECT id,order_status,order_status,${note} FROM public.orders WHERE customer_id=${payment.customer_id}::uuid AND id::text IN (SELECT jsonb_array_elements_text(${JSON.stringify(row.metadata.orderIds)}::jsonb))`;
    await tx.$executeRaw`INSERT INTO public.notifications(user_id,title,message) VALUES(${payment.customer_id}::uuid,${note},'Open your orders to see the latest payment status.')`;
    if(status==='captured')await tx.$executeRaw`UPDATE public.payments SET metadata=metadata||jsonb_build_object('requiresReview',true,'reviewReason','Payment received after order cancellation') WHERE id=${payment.id}::uuid AND EXISTS(SELECT 1 FROM public.orders WHERE order_status='cancelled' AND id::text IN (SELECT jsonb_array_elements_text(${JSON.stringify(row.metadata.orderIds)}::jsonb)))`;
   }
  }
  return {paid:status==='captured',status};
 });
}
