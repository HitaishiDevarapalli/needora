'use client';

import { signInPath } from '@/lib/urls';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Minus, Plus } from 'lucide-react';
import { loadCheckout, type GatewayConstructor } from '@/components/PayOrdersButton';
import styles from '@/components/Storefront.module.css';
import { spacedMobile, mobileDigits } from '@/lib/phone';
import type { EventRegistration } from '@/lib/eventRegistration';

const rupees = (value: number) => '₹' + value.toLocaleString('en-IN');
const INPUT = 'mt-1.5 block w-full min-h-[48px] rounded-[10px] border border-[#CFDDD8] bg-white px-3.5 text-base text-[#0C2422] outline-none focus:border-[#0B7268]';

export default function EventRegister({ eventId, path, title, price, closed }: { eventId: string; path: string; title: string; price: number; closed: boolean }) {
  const [stage, setStage] = useState<'loading' | 'signin' | 'form' | 'soon'>('loading');
  const [saved, setSaved] = useState<EventRegistration | null>(null);
  const [changing, setChanging] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', people: 1 });
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [testMode, setTestMode] = useState(false);
  const url = `/api/events/${eventId}/register`;

  useEffect(() => {
    let active = true;
    fetch(url, { cache: 'no-store' }).then(async (response) => {
      if (!active) return;
      if (response.status === 401) return setStage('signin');
      const body = await response.json();
      if (!response.ok || !body.open) return setStage('soon');
      const mine: EventRegistration | null = body.registration;
      setSaved(mine);
      setForm({
        name: mine?.full_name || body.profile.name,
        phone: spacedMobile(mobileDigits(mine?.phone || body.profile.phone)),
        email: mine?.email || body.profile.email,
        people: mine?.people || 1,
      });
      setStage('form');
    }).catch(() => { if (active) setStage('soon'); });
    if (price) fetch('/api/payments/create').then((response) => response.json()).then((body) => { if (active) setTestMode(body.mode === 'test'); }).catch(() => {});
    return () => { active = false; };
  }, [url, price]);

  const pay = async (payment: { orderId: string; amount: number; keyId: string }) => {
    setBusy('Opening payment…');
    await loadCheckout();
    const Razorpay = (window as unknown as { Razorpay: GatewayConstructor }).Razorpay;
    const gateway = new Razorpay({
      key: payment.keyId, order_id: payment.orderId, amount: payment.amount, currency: 'INR',
      name: 'Needora', description: title,
      prefill: { name: form.name, contact: '+91' + mobileDigits(form.phone), email: form.email || undefined },
      theme: { color: '#0B7268' },
      handler: async (result: Record<string, string>) => {
        setBusy('Confirming payment…');
        try {
          const response = await fetch('/api/events/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(result) });
          const body = await response.json();
          if (!response.ok) throw new Error(body.error || 'Your payment is still being confirmed. Check this page again in a few minutes before paying again.');
          setSaved((row) => row && { ...row, status: 'paid' });
        } catch (problem) {
          setError(problem instanceof Error ? problem.message : 'Your payment could not be confirmed.');
        } finally {
          setBusy('');
        }
      },
      modal: { ondismiss: () => { setBusy(''); setError('You have not paid yet. Your details are saved, so you can pay when you are ready.'); } },
    });
    gateway.open();
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy('Saving…');
    setError('');
    try {
      const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const body = await response.json();
      if (response.status === 401) return setStage('signin');
      if (!response.ok) throw new Error(body.error);
      setSaved(body.registration);
      setChanging(false);
      if (body.payment) return await pay(body.payment);
      setBusy('');
    } catch (problem) {
      setBusy('');
      setError(problem instanceof Error && problem.message ? problem.message : 'Something went wrong. Please try again.');
    }
  };

  const heading = 'text-2xl font-bold tracking-tight';
  if (saved && ['registered', 'paid'].includes(saved.status) && !changing) {
    return (
      <div role="status">
        <h2 className={`${heading} flex items-center gap-2.5`}><CheckCircle2 className="h-7 w-7 text-[#0B7268]" aria-hidden="true" /> You are registered</h2>
        <dl className={`${styles.rows} mt-5`}>
          <div><dt>Name</dt><dd>{saved.full_name}</dd></div>
          <div><dt>Mobile</dt><dd>+91 {spacedMobile(mobileDigits(saved.phone))}</dd></div>
          <div><dt>People</dt><dd>{saved.people}</dd></div>
          {saved.status === 'paid' && <div><dt>Paid</dt><dd>{rupees(Number(saved.amount_inr))}</dd></div>}
          <div><dt>Reference</dt><dd>{saved.id.slice(0, 8).toUpperCase()}</dd></div>
        </dl>
        {saved.status === 'registered' && !closed && <button type="button" onClick={() => setChanging(true)} className="mt-4 min-h-11 font-semibold text-[#0B7268] hover:underline">Change my details</button>}
      </div>
    );
  }
  if (closed) return <div><h2 className={heading}>Registration has closed</h2><p className="mt-2 text-[#546C68]">This event is over. <Link href="/events" className="font-semibold text-[#0B7268] underline">See other events</Link></p></div>;
  if (stage === 'loading') return <p role="status" className="text-[#546C68]">Loading the form…</p>;
  if (stage === 'soon') return <div><h2 className={heading}>Register</h2><p className="mt-2 text-[#546C68]">Registration is not available right now. Please try again later.</p></div>;
  if (stage === 'signin') {
    return (
      <div>
        <h2 className={heading}>Register</h2>
        <p className="mt-2 text-[#546C68]">Sign in first. We will fill in your name and mobile number for you.</p>
        <div className={styles.actions}><Link href={signInPath(path)} className={`${styles.btn} ${styles.primary}`}>Sign in to register</Link></div>
      </div>
    );
  }
  const total = price * form.people;
  const step = (by: number) => setForm((now) => ({ ...now, people: Math.min(10, Math.max(1, now.people + by)) }));
  return (
    <form onSubmit={submit} className="space-y-5">
      <h2 className={heading}>Register</h2>
      <label className="block font-semibold">Full name
        <input required minLength={2} maxLength={100} autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className={INPUT} />
      </label>
      <label className="block font-semibold">Mobile number
        <span className="mt-1.5 flex min-h-[48px] items-center rounded-[10px] border border-[#CFDDD8] focus-within:border-[#0B7268]">
          <span className="border-r border-[#CFDDD8] px-3.5 font-medium text-[#546C68]">+91</span>
          <input required type="tel" inputMode="numeric" autoComplete="tel-national" pattern="[6-9][0-9]{4} [0-9]{5}" title="Enter a 10-digit mobile number" value={form.phone} onChange={(event) => setForm({ ...form, phone: spacedMobile(mobileDigits(event.target.value)) })} className="min-w-0 flex-1 bg-transparent px-3.5 text-base outline-none" />
        </span>
      </label>
      <label className="block font-semibold">Email <span className="font-normal text-[#546C68]">(optional)</span>
        <input type="email" maxLength={200} autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className={INPUT} />
      </label>
      <div className="flex items-center justify-between gap-4">
        <span className="font-semibold" id="people-label">How many people?</span>
        <span className="flex items-center gap-1" role="group" aria-labelledby="people-label">
          <button type="button" aria-label="One less" disabled={form.people <= 1} onClick={() => step(-1)} className="grid h-11 w-11 place-items-center rounded-[10px] border border-[#CFDDD8] disabled:opacity-40"><Minus className="h-4 w-4" /></button>
          <output className="w-11 text-center text-lg font-semibold">{form.people}</output>
          <button type="button" aria-label="One more" disabled={form.people >= 10} onClick={() => step(1)} className="grid h-11 w-11 place-items-center rounded-[10px] border border-[#CFDDD8] disabled:opacity-40"><Plus className="h-4 w-4" /></button>
        </span>
      </div>
      {total > 0 && <p className="flex justify-between border-t border-[#DAE5E1] pt-4 text-lg font-bold"><span>Total</span><span>{rupees(total)}</span></p>}
      {error && <p role="alert" className="text-[#B42318]">{error}</p>}
      <button disabled={Boolean(busy)} className="min-h-[50px] w-full rounded-[10px] bg-[#0B7268] px-5 text-base font-semibold text-white hover:bg-[#095A54] disabled:opacity-60">
        {busy || (total > 0 ? `Pay ${rupees(total)} and register` : changing ? 'Save my details' : 'Register')}
      </button>
      {total > 0 && testMode && <p className="text-sm text-[#546C68]">Payments are in test mode. No real money is taken.</p>}
    </form>
  );
}
