import {NextResponse} from 'next/server';import {z} from 'zod';
import {getServerUnifiedSession} from '@/lib/auth/unifiedSession';import {createPayment,paymentConfiguration} from '@/lib/payments';
export async function GET(){return NextResponse.json(paymentConfiguration());}
export async function POST(request:Request){
 const session=await getServerUnifiedSession();if(!session)return NextResponse.json({error:'Sign in to pay.'},{status:401});
 if(!paymentConfiguration().configured)return NextResponse.json({error:'Online payments are not configured yet.'},{status:503});
 const parsed=z.object({orderIds:z.array(z.string().uuid()).min(1).max(20),requestKey:z.string().uuid()}).safeParse(await request.json().catch(()=>null));
 if(!parsed.success||new Set(parsed.data.orderIds).size!==parsed.data.orderIds.length)return NextResponse.json({error:'Select valid orders and a checkout reference.'},{status:400});
 try{const payment=await createPayment(session.userId,parsed.data.orderIds,parsed.data.requestKey);return NextResponse.json({...payment,keyId:process.env.RAZORPAY_KEY_ID,mode:paymentConfiguration().mode});}catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Unable to start payment.'},{status:400});}
}
