'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PayOrdersButton from '@/components/PayOrdersButton';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

interface BasketItem {
  id: string;
  productId: string;
  variantId?: string;
  quantity: number;
  product: { name: string; indicativePrice: number; business: { name: string } };
  variant?: { priceInr: number; name: string };
}

export default function CheckoutPage() {
  const router = useRouter();
  const [items, setItems] = useState<BasketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [coupon, setCoupon] = useState('');
  const [payment, setPayment] = useState('in_store_pickup');
  const[pendingOrders,setPendingOrders]=useState<any[]>([]);const[paymentReady,setPaymentReady]=useState<{configured:boolean;mode:string}|null>(null);
  useEffect(()=>{fetch('/api/payments/create').then(response=>response.json()).then(setPaymentReady).catch(()=>setPaymentReady(null));},[]);
  const checkoutKey = useRef<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetch('/api/cart', { signal: controller.signal, cache: 'no-store' }).then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load your basket.');
        return data;
      }),
      fetch('/api/auth/session', { signal: controller.signal, cache: 'no-store' }).then(response => response.json()),
    ]).then(([basket, identity]) => {
      if (!basket.authenticated) throw new Error('Sign in before reserving items.');
      setItems(basket.items);
      setName(identity.session?.name || '');
      setPhone(identity.session?.phone || '');
    }).catch(error => {
      if (!controller.signal.aborted) setError(error.message);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, []);

  const subtotal = items.reduce((sum, item) => sum + (item.variant?.priceInr ?? item.product.indicativePrice) * item.quantity, 0);
  const placeOrder = async (event: React.FormEvent) => {
    event.preventDefault();
    if (placing) return;
    setPlacing(true);
    setError('');
    checkoutKey.current ||= crypto.randomUUID();
    try {
      const response = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: name, customerPhone: phone, deliveryAddress: address, city,
          paymentMethod: payment, couponCode: coupon, idempotencyKey: checkoutKey.current,
          items: items.map(item => ({ productId: item.productId, variantId: item.variantId || undefined, quantity: item.quantity })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to place the order.');
      window.dispatchEvent(new Event('needora_cart_update'));
      if(payment==='card'){setPendingOrders(data.orders);return;}
      router.push(data.orders.length === 1 ? '/orders/' + data.orders[0].orderNumber : '/orders');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to place the order.');
    } finally {
      setPlacing(false);
    }
  };

  if(pendingOrders.length)return <div className="premium-site min-h-screen text-[#ecfdf5] flex flex-col"><Header/><main className="premium-container flex-1 py-16"><h1 className="text-3xl font-semibold text-[#ecfdf5]">Complete your payment</h1><p className="my-6 text-sm text-[#9ecbb5]">Your order is reserved. Payment is confirmed only after secure server verification.{paymentReady?.mode==='test'?' This is a Razorpay test payment.':''}</p><PayOrdersButton orderIds={pendingOrders.map(row=>row.id)} requestKey={checkoutKey.current||undefined} name={name} phone={phone} onPaid={()=>router.push('/orders')}/><Link href="/orders" className="mt-8 inline-block text-sm text-[#34d399] underline">View pending orders</Link></main><Footer/></div>;
  return (
    <div className="premium-site min-h-screen text-[#ecfdf5] flex flex-col">
      <Header />
      <main className="nd-perspective mx-auto w-full max-w-5xl flex-1 px-4 py-10">
        <div className="mb-4 flex items-center gap-4 text-xs font-semibold">
          <Link href="/cart" className="text-[#84d8ae] hover:text-[#ecfdf5]">← Back to Shopping Bag</Link>
          <Link href="/shops" className="text-[#34d399] hover:underline">Browse Stores</Link>
        </div>
        <h1 className="mb-6 text-2xl sm:text-3xl font-extrabold text-[#ecfdf5]">Reserve for delivery or pickup</h1>
        {error && <p role="alert" className="mb-5 rounded-xl border border-rose-400/30 bg-rose-500/15 p-4 text-sm text-rose-200">{error}</p>}
        {loading ? <p className="text-[#9ecbb5]">Loading your basket…</p> : items.length === 0 ? (
          <div className="nd-3d-surface rounded-2xl p-8">
            <p className="text-[#c8e7d7]">Your basket is empty.</p>
            <Link href="/products" className="mt-4 inline-block font-bold text-[#34d399] underline">Browse products</Link>
          </div>
        ) : (
          <form onSubmit={placeOrder} className="grid gap-6 md:grid-cols-2">
            <section className="nd-3d-surface space-y-4 rounded-2xl p-6">
              <h2 className="font-bold text-[#ecfdf5]">Contact and delivery details</h2>
              <label className="block text-sm text-[#c8e7d7]">Recipient name
                <input required minLength={2} value={name} onChange={event => setName(event.target.value)}
                  className="mt-1 w-full rounded-xl border border-emerald-400/25 bg-[#041d15]/85 p-3 text-[#ecfdf5] outline-none focus:border-[#34d399]" autoComplete="name" />
              </label>
              <label className="block text-sm text-[#c8e7d7]">Contact number
                <input required minLength={8} type="tel" value={phone} onChange={event => setPhone(event.target.value)}
                  className="mt-1 w-full rounded-xl border border-emerald-400/25 bg-[#041d15]/85 p-3 text-[#ecfdf5] outline-none focus:border-[#34d399]" autoComplete="tel" />
              </label>
              <label className="block text-sm text-[#c8e7d7]">Address
                <textarea required minLength={4} value={address} onChange={event => setAddress(event.target.value)}
                  className="mt-1 w-full rounded-xl border border-emerald-400/25 bg-[#041d15]/85 p-3 text-[#ecfdf5] outline-none focus:border-[#34d399]" autoComplete="street-address" />
              </label>
              <label className="block text-sm text-[#c8e7d7]">City
                <input required minLength={2} value={city} onChange={event => setCity(event.target.value)}
                  className="mt-1 w-full rounded-xl border border-emerald-400/25 bg-[#041d15]/85 p-3 text-[#ecfdf5] outline-none focus:border-[#34d399]" autoComplete="address-level2" />
              </label>
              <label className="block text-sm text-[#c8e7d7]">Payment
                <select value={payment} onChange={event => setPayment(event.target.value)} className="mt-1 w-full rounded-xl border border-emerald-400/25 bg-[#041d15]/85 p-3 text-[#ecfdf5] outline-none focus:border-[#34d399]">
                  <option value="in_store_pickup">Pay at the store</option>
                  {paymentReady?.configured&&<option value="card">Pay online with Razorpay{paymentReady.mode==='test'?' (test mode)':''}</option>}<option value="cod">Pay on delivery</option>
                </select>
              </label>
            </section>
            <section className="nd-3d-surface space-y-4 rounded-2xl p-6">
              <h2 className="font-bold text-[#ecfdf5]">Your items</h2>
              {items.map(item => (
                <div key={item.id} className="flex justify-between gap-4 border-b border-emerald-400/20 pb-4 text-sm">
                  <div><p className="font-semibold text-[#ecfdf5]">{item.product.name}</p><p className="text-[#9ecbb5]">{item.product.business.name} · Qty {item.quantity}</p></div>
                  <p className="font-semibold text-[#34d399]">₹{((item.variant?.priceInr ?? item.product.indicativePrice) * item.quantity).toLocaleString('en-IN')}</p>
                </div>
              ))}
              <label className="block text-sm text-[#c8e7d7]">Coupon code, optional
                <input value={coupon} onChange={event => setCoupon(event.target.value)} placeholder="e.g. LOCAL25" className="mt-1 w-full rounded-xl border border-emerald-400/25 bg-[#041d15]/85 p-3 text-[#ecfdf5] outline-none focus:border-[#34d399]" />
              </label>
              <p className="flex justify-between font-bold text-base"><span>Subtotal</span><span className="text-[#34d399]">₹{subtotal.toLocaleString('en-IN')}</span></p>
              <p className="text-xs text-[#9ecbb5]">Availability, prices and any coupon discount are verified when you reserve.</p>
              <button disabled={placing} className="nd-3d-btn w-full rounded-xl p-3.5 font-bold disabled:opacity-50 cursor-pointer">
                {placing ? 'Saving reservation…' : 'Place reservation (₹0 Platform Fee)'}
              </button>
            </section>
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
}
