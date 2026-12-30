import 'server-only';
import { accountTransaction, paymentReconciliationTransaction, getSql } from '@/lib/supabase/transactions';
import { razorpayRequest } from '@/lib/payments';

/** A problem worth showing to the person exactly as written. */
export class RegistrationError extends Error {}

export interface EventRegistration {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  people: number;
  amount_inr: number;
  status: 'registered' | 'pending' | 'paid' | 'refunded';
}
type Row = EventRegistration & { event_id: string; user_id: string; gateway_order_id: string | null; gateway_payment_id: string | null };

/** An event takes sign-ups until it ends, or until the end of its day when no end was given. */
export function registrationClosed(event: { starts_at: string | Date; ends_at?: string | Date | null }, now = new Date()) {
  if (event.ends_at) return new Date(event.ends_at) <= now;
  const indianDay = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  return indianDay(new Date(event.starts_at)) < indianDay(now);
}

const shown = (row: Row): EventRegistration => ({
  id: row.id, full_name: row.full_name, phone: row.phone, email: row.email,
  people: row.people, amount_inr: Number(row.amount_inr), status: row.status,
});

/**
 * Saves the form. A free event is confirmed at once; a paid one waits for Razorpay.
 * The price always comes from the event, never from the browser.
 */
export async function registerForEvent(
  userId: string,
  eventId: string,
  form: { name: string; phone: string; email: string | null; people: number },
  canTakePayments: boolean,
) {
  return accountTransaction(userId, async (tx) => {
    const [event] = await tx.$queryRaw<Array<{ id: string; title: string; starts_at: Date; ends_at: Date | null; price_inr: unknown }>>`
      SELECT id, title, starts_at, ends_at, price_inr FROM public.events WHERE id = ${eventId}::uuid AND is_published FOR SHARE`;
    if (!event) throw new RegistrationError('This event is no longer available.');
    if (registrationClosed(event)) throw new RegistrationError('Registration for this event has closed.');

    const [current] = await tx.$queryRaw<Row[]>`
      SELECT * FROM public.event_registrations WHERE event_id = ${eventId}::uuid AND user_id = ${userId}::uuid FOR UPDATE`;
    if (current?.status === 'paid') return { registration: shown(current) };

    const paise = Math.round(Number(event.price_inr) * 100) * form.people;
    if (paise && !canTakePayments) throw new RegistrationError('Online payment is not available right now. Please try again later.');
    const status = paise ? 'pending' : 'registered';
    const samePayment = current?.status === 'pending' && current.gateway_order_id && Math.round(Number(current.amount_inr) * 100) === paise;

    const [saved] = await tx.$queryRaw<Row[]>`
      INSERT INTO public.event_registrations (event_id, user_id, full_name, phone, email, people, amount_inr, status)
      VALUES (${eventId}::uuid, ${userId}::uuid, ${form.name}, ${form.phone}, ${form.email}, ${form.people}, ${paise / 100}, ${status})
      ON CONFLICT (event_id, user_id) DO UPDATE SET full_name = EXCLUDED.full_name, phone = EXCLUDED.phone, email = EXCLUDED.email,
        people = EXCLUDED.people, amount_inr = EXCLUDED.amount_inr, status = EXCLUDED.status, updated_at = now()
      RETURNING *`;
    if (!paise) return { registration: shown(saved) };

    let orderId = samePayment ? current.gateway_order_id! : '';
    if (!orderId) {
      // The order carries what it pays for, so it still counts if the form is changed later.
      const order = await razorpayRequest('orders', 'POST', {
        amount: paise, currency: 'INR', receipt: 'ev_' + saved.id.replaceAll('-', ''),
        notes: { event_registration: saved.id, people: String(form.people) },
      });
      orderId = String(order.id);
      await tx.$executeRaw`UPDATE public.event_registrations SET gateway_order_id = ${orderId}, gateway_payment_id = NULL WHERE id = ${saved.id}::uuid`;
    }
    return { registration: shown(saved), payment: { orderId, amount: paise } };
  });
}

/** Asks Razorpay what really happened to a payment and records it. Used by the browser's return and by the webhook. */
export async function settleEventPayment(paymentId: string, expectedUserId?: string) {
  if (!/^pay_[A-Za-z0-9]+$/.test(paymentId)) throw new Error('Invalid payment reference.');
  let payment = await razorpayRequest('payments/' + paymentId);
  if (!payment.order_id) return { paid: false, status: 'ignored' };
  const order = await razorpayRequest('orders/' + payment.order_id);
  const registrationId = order.notes?.event_registration;
  if (!registrationId) return { paid: false, status: 'ignored' };

  const [owner] = await getSql().$queryRaw<Array<{ user_id: string }>>`SELECT user_id FROM public.event_registrations WHERE id = ${registrationId}::uuid`;
  if (!owner || (expectedUserId && owner.user_id !== expectedUserId)) throw new Error('Payment does not belong to this registration.');
  if (payment.currency !== 'INR' || payment.amount !== order.amount) throw new Error('Payment amount does not match.');
  if (payment.status === 'authorized') {
    payment = await razorpayRequest('payments/' + paymentId + '/capture', 'POST', { amount: payment.amount, currency: 'INR' });
  }

  return paymentReconciliationTransaction(owner.user_id, async (tx) => {
    const [row] = await tx.$queryRaw<Row[]>`SELECT * FROM public.event_registrations WHERE id = ${registrationId}::uuid FOR UPDATE`;
    if (payment.status === 'refunded' || (payment.amount_refunded || 0) >= payment.amount) {
      await tx.$executeRaw`UPDATE public.event_registrations SET status = 'refunded', updated_at = now() WHERE id = ${row.id}::uuid AND gateway_payment_id = ${paymentId}`;
      await tx.$executeRaw`UPDATE public.event_registrations SET extra_payment_id = NULL WHERE id = ${row.id}::uuid AND extra_payment_id = ${paymentId}`;
      return { paid: false, status: 'refunded' };
    }
    if (payment.status !== 'captured') return { paid: false, status: String(payment.status) };
    if (row.gateway_payment_id === paymentId) return { paid: row.status === 'paid', status: row.status };
    if (row.status === 'paid') {
      await tx.$executeRaw`UPDATE public.event_registrations SET extra_payment_id = ${paymentId}, updated_at = now() WHERE id = ${row.id}::uuid`;
      return { paid: true, status: 'paid' };
    }
    await tx.$executeRaw`
      UPDATE public.event_registrations SET status = 'paid', gateway_order_id = ${payment.order_id}, gateway_payment_id = ${paymentId},
        people = ${Number(order.notes.people)}, amount_inr = ${payment.amount / 100}, updated_at = now()
      WHERE id = ${row.id}::uuid`;
    await tx.$executeRaw`
      INSERT INTO public.notifications (user_id, title, message, action_url)
      SELECT ${owner.user_id}::uuid, 'You are registered', 'Your payment for ' || title || ' was received.', '/events/' || COALESCE(slug, id::text) FROM public.events WHERE id = ${row.event_id}::uuid`;
    return { paid: true, status: 'paid' };
  });
}
