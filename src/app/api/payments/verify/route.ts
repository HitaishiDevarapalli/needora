import { after, NextResponse } from 'next/server';
import { deliverPushes } from '@/lib/push';import {z} from 'zod';
import {getServerUnifiedSession} from '@/lib/auth/unifiedSession';import {getSupabaseServiceClient} from '@/lib/supabase/server';import {matchesSignature,reconcilePayment} from '@/lib/payments';
export async function POST(request:Request){
  after(deliverPushes);
 const session=await getServerUnifiedSession();if(!session)return NextResponse.json({error:'Sign in to verify payment.'},{status:401});
 const body=z.object({paymentRecordId:z.string().uuid(),razorpay_payment_id:z.string().regex(/^pay_[A-Za-z0-9]+$/),razorpay_signature:z.string()}).safeParse(await request.json().catch(()=>null));
 if(!body.success)return NextResponse.json({error:'Invalid payment verification.'},{status:400});
 const payment=await getSupabaseServiceClient()?.from('payments').select('gateway_order_id').eq('id',body.data.paymentRecordId).eq('customer_id',session.userId).maybeSingle();
 const secret=process.env.RAZORPAY_KEY_SECRET;
 if(!secret||!payment?.data?.gateway_order_id||!matchesSignature(payment.data.gateway_order_id+'|'+body.data.razorpay_payment_id,body.data.razorpay_signature,secret))return NextResponse.json({error:'Payment signature could not be verified.'},{status:400});
 try{const result=await reconcilePayment(body.data.razorpay_payment_id,session.userId,true);return NextResponse.json(result,{status:result.paid?200:409});}catch{return NextResponse.json({error:'The payment is awaiting server confirmation. Check your order status before retrying.'},{status:503});}
}
