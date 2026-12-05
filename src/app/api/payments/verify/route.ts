import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getRazorpayClient, verifyRazorpayPaymentSignature } from '@/lib/razorpay';

export const dynamic = 'force-dynamic';

const verifySchema = z.object({
  razorpay_order_id: z.string().min(5),
  razorpay_payment_id: z.string().min(5),
  razorpay_signature: z.string().min(10),
});

/**
 * POST /api/payments/verify
 * Verifies Razorpay Checkout signature AND confirms actual payment capture status via Razorpay API
 * before updating payments, orders, and customer_transactions.
 */
export async function POST(req: NextRequest) {
  const session = getServerUnifiedSession();
  if (!session) {
    return NextResponse.json({ error: 'Authentication required to verify payment.' }, { status: 401 });
  }

  let body: z.infer<typeof verifySchema>;
  try {
    const parsed = verifySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Incomplete Razorpay payment response fields.' }, { status: 400 });
    }
    body = parsed.data;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request.' }, { status: 400 });
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const { client: razorpay, error: rzpError } = getRazorpayClient();
  if (!razorpay) {
    return NextResponse.json({ error: rzpError || 'Razorpay SDK unconfigured.' }, { status: 503 });
  }

  try {
    // 1. Verify ownership & look up existing payment row
    const { data: paymentRow } = await supabase
      .from('payments')
      .select('*, orders(id, order_number, customer_id, total_inr, payment_status)')
      .eq('razorpay_order_id', body.razorpay_order_id)
      .maybeSingle();

    if (!paymentRow) {
      return NextResponse.json({ error: 'Payment order not found.' }, { status: 404 });
    }

    const ownerId = paymentRow.customer_id || (paymentRow as any).orders?.customer_id;
    if (ownerId !== session.userId) {
      return NextResponse.json({ error: 'Unauthorized: You do not own this order.' }, { status: 403 });
    }

    // Prevent duplicate processing if already captured
    if (paymentRow.status === 'captured' || paymentRow.status === 'paid') {
      return NextResponse.json({
        verified: true,
        duplicate: true,
        status: 'captured',
        orderId: paymentRow.order_id,
        orderNumber: (paymentRow as any).orders?.order_number,
        razorpayPaymentId: paymentRow.razorpay_payment_id,
      });
    }

    // 2. Cryptographic HMAC SHA-256 signature verification
    const signatureValid = verifyRazorpayPaymentSignature({
      orderId: body.razorpay_order_id,
      paymentId: body.razorpay_payment_id,
      signature: body.razorpay_signature,
    });

    if (!signatureValid) {
      await supabase
        .from('payments')
        .update({
          status: 'failed',
          failure_reason: 'Invalid Razorpay signature verification',
        })
        .eq('id', paymentRow.id);

      return NextResponse.json(
        { verified: false, status: 'failed', error: 'Invalid payment signature.' },
        { status: 400 }
      );
    }

    // 3. Server-to-Server verification against official Razorpay Payments API
    const fetched = await razorpay.payments.fetch(body.razorpay_payment_id);
    const expectedPaise = Math.round(Number(paymentRow.amount_inr) * 100);

    if (
      fetched.order_id !== body.razorpay_order_id ||
      fetched.currency !== 'INR' ||
      Number(fetched.amount) !== expectedPaise
    ) {
      await supabase
        .from('payments')
        .update({
          status: 'failed',
          failure_reason: 'Razorpay payment order/amount/currency mismatch',
        })
        .eq('id', paymentRow.id);

      return NextResponse.json(
        { verified: false, status: 'failed', error: 'Payment details do not match order amount.' },
        { status: 400 }
      );
    }

    const actualMethod = fetched.method || paymentRow.payment_method || 'upi';

    if (fetched.status === 'captured') {
      await supabase
        .from('payments')
        .update({
          razorpay_payment_id: body.razorpay_payment_id,
          gateway_payment_id: body.razorpay_payment_id,
          razorpay_signature: body.razorpay_signature,
          payment_method: actualMethod,
          status: 'captured',
          failure_reason: null,
        })
        .eq('id', paymentRow.id);

      if (paymentRow.order_id) {
        await supabase
          .from('orders')
          .update({
            payment_status: 'paid',
            order_status: 'confirmed',
            payment_method: actualMethod === 'netbanking' || actualMethod === 'card' || actualMethod === 'upi' ? actualMethod : 'upi',
          })
          .eq('id', paymentRow.order_id);

        await supabase.from('customer_transactions').insert({
          customer_id: session.userId,
          transaction_type: 'product_enquiry',
          reference_id: paymentRow.order_id,
          merchant_name: 'Needora Verified Merchant',
          summary_title: `Order #${(paymentRow as any).orders?.order_number || ''} Paid via ${actualMethod.toUpperCase()}`,
          amount_inr: Number(paymentRow.amount_inr),
          settlement_mode: `Razorpay Test Mode (${body.razorpay_payment_id})`,
          status: 'paid',
        });
      }

      return NextResponse.json({
        verified: true,
        status: 'captured',
        paymentMethod: actualMethod,
        orderId: paymentRow.order_id,
        orderNumber: (paymentRow as any).orders?.order_number,
        razorpayPaymentId: body.razorpay_payment_id,
        amountInr: Number(paymentRow.amount_inr),
      });
    }

    if (fetched.status === 'authorized' || fetched.status === 'created') {
      await supabase
        .from('payments')
        .update({
          razorpay_payment_id: body.razorpay_payment_id,
          gateway_payment_id: body.razorpay_payment_id,
          razorpay_signature: body.razorpay_signature,
          payment_method: actualMethod,
          status: 'pending',
        })
        .eq('id', paymentRow.id);

      return NextResponse.json(
        {
          verified: false,
          status: 'pending',
          message: 'Payment is authorized and awaiting capture/webhook confirmation.',
          orderId: paymentRow.order_id,
          orderNumber: (paymentRow as any).orders?.order_number,
        },
        { status: 202 }
      );
    }

    // Payment failed or refunded
    await supabase
      .from('payments')
      .update({
        razorpay_payment_id: body.razorpay_payment_id,
        gateway_payment_id: body.razorpay_payment_id,
        payment_method: actualMethod,
        status: 'failed',
        failure_reason: fetched.error_description || `Razorpay status: ${fetched.status}`,
      })
      .eq('id', paymentRow.id);

    if (paymentRow.order_id) {
      await supabase
        .from('orders')
        .update({ payment_status: 'failed' })
        .eq('id', paymentRow.order_id);
    }

    return NextResponse.json(
      {
        verified: false,
        status: 'failed',
        error: fetched.error_description || 'Payment was not captured.',
      },
      { status: 402 }
    );
  } catch (err: any) {
    console.error('POST /api/payments/verify error:', err?.message || err);
    return NextResponse.json({ error: 'Payment verification failed.' }, { status: 500 });
  }
}
