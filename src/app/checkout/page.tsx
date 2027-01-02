'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PayOrdersButton from '@/components/PayOrdersButton';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { getClientAuthSession } from '@/lib/auth/clientSessionCache';
import { getStoredAutofill, saveAutofillDetails } from '@/lib/autofill';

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
  // The order button sits low on a long page. The short payment page after it starts from the top, not at the footer.
  useEffect(() => { if (pendingOrders.length) window.scrollTo({ top: 0, behavior: 'instant' }); }, [pendingOrders]);
  const checkoutKey = useRef<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const cached = getStoredAutofill();
    setName((prev) => prev || cached.name || '');
    setPhone((prev) => prev || cached.phone || '');
    setAddress((prev) => prev || cached.address || '');
    setCity((prev) => prev || cached.city || '');

    Promise.all([
      fetch('/api/cart', { signal: controller.signal, cache: 'no-store' }).then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load your basket.');
        return data;
      }),
      getClientAuthSession(),
      fetch('/api/account/data?resource=addresses', { signal: controller.signal, cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ]).then(([basket, identity, addrData]) => {
      if (!basket.authenticated) throw new Error('Sign in before reserving items.');
      setItems(basket.items);
      const addrList = Array.isArray(addrData?.records) ? addrData.records : [];
      const primaryAddr = addrList.find((a: any) => a.is_default) || addrList[0];
      setName((prev) => prev || identity.session?.name || '');
      setPhone((prev) => prev || identity.session?.phone || '');
      if (primaryAddr) {
        setAddress((prev) => prev || primaryAddr.address_line || '');
        setCity((prev) => prev || primaryAddr.city || '');
      }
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
    const trimmedName = name.trim();
    const cleanedPhone = phone.replace(/[\s\-()]/g, '');
    const trimmedAddress = address.trim();
    const trimmedCity = city.trim();
    if (trimmedName.length < 2 || !/[a-zA-Z]/.test(trimmedName)) {
      setError('Please enter a valid recipient name (at least 2 letters).');
      return;
    }
    if (!/^(?:\+91)?[6-9]\d{9}$|^\+?[1-9]\d{9,14}$/.test(cleanedPhone)) {
      setError('Please enter a valid 10-digit mobile number (numbers only, e.g. 9876543210 or +919876543210).');
      return;
    }
    if (trimmedAddress.length < 5 || !/[a-zA-Z]{2,}/.test(trimmedAddress)) {
      setError('Please enter a complete delivery address (at least 5 characters with street/area name).');
      return;
    }
    if (!/^[a-zA-Z\s.\-]{2,80}$/.test(trimmedCity)) {
      setError('Please enter a valid city name (letters only).');
      return;
    }
    setPlacing(true);
    setError('');
    checkoutKey.current ||= crypto.randomUUID();
    try {
      const response = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: trimmedName, customerPhone: cleanedPhone, deliveryAddress: trimmedAddress, city: trimmedCity,
          paymentMethod: payment, couponCode: coupon.trim(), idempotencyKey: checkoutKey.current,
          items: items.map(item => ({ productId: item.productId, variantId: item.variantId || undefined, quantity: item.quantity })),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to place the order.');
      saveAutofillDetails({
        name: trimmedName,
        phone: cleanedPhone,
        address: trimmedAddress,
        city: trimmedCity,
      });
      window.dispatchEvent(new Event('needora_cart_update'));
      if(payment==='card'){setPendingOrders(data.orders);return;}
      router.push(data.orders.length === 1 ? '/orders/' + data.orders[0].orderNumber : '/orders');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to place the order.');
    } finally {
      setPlacing(false);
    }
  };

  if(pendingOrders.length)return <div className="premium-site min-h-screen text-[#062B2A] flex flex-col"><Header/><main className="premium-container min-h-[85vh] flex-1 py-16"><h1 className="text-3xl font-semibold text-[#062B2A]">Complete your payment</h1><p className="my-6 text-sm text-[#546C68]">Your order is saved. The payment window opens by itself. If it doesn’t, press the button.{paymentReady?.mode==='test'?' This is a Razorpay test payment.':''}</p><PayOrdersButton openNow orderIds={pendingOrders.map(row=>row.id)} requestKey={checkoutKey.current||undefined} name={name} phone={phone} onPaid={()=>router.push('/orders')}/><Link href="/orders" className="mt-8 inline-block text-sm text-[#0B7268] underline">View pending orders</Link></main><Footer/></div>;
  return (
    <div className="premium-site min-h-screen text-[#062B2A] flex flex-col">
      <Header />
      <main className="nd-perspective mx-auto w-full max-w-5xl flex-1 px-4 py-10">
        <div className="mb-4 flex items-center gap-4 text-xs font-semibold">
          <Link href="/cart" className="text-[#062B2A] hover:text-[#062B2A]">← Back to Shopping Bag</Link>
          <Link href="/shops" className="text-[#0B7268] hover:underline">Browse Stores</Link>
        </div>
        <h1 className="mb-6 text-2xl sm:text-3xl font-extrabold text-[#062B2A]">Reserve for delivery or pickup</h1>
        {error && <p role="alert" className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">{error}</p>}
        {loading ? <p className="text-[#546C68]">Loading your basket…</p> : items.length === 0 ? (
          <div className="nd-3d-surface rounded-2xl p-8">
            <p className="text-[#062B2A]">Your basket is empty.</p>
            <Link href="/products" className="mt-4 inline-block font-bold text-[#0B7268] underline">Browse products</Link>
          </div>
        ) : (
          <form onSubmit={placeOrder} className="grid gap-6 md:grid-cols-2">
            <section className="nd-3d-surface space-y-4 rounded-2xl p-6">
              <h2 className="font-bold text-[#062B2A]">Contact and delivery details</h2>
              <label className="block text-sm font-medium text-[#062B2A]">Recipient name
                <input required minLength={2} maxLength={100} value={name} onChange={event => setName(event.target.value)}
                  placeholder="Full name"
                  className="mt-1 w-full rounded-xl border border-[#062B2A]/25 bg-white p-3 text-[#2C4643] placeholder:text-[#546C68]/60 outline-none focus:border-[#0B7268]" autoComplete="name" />
              </label>
              <label className="block text-sm font-medium text-[#062B2A]">Contact number
                <input required minLength={10} maxLength={16} type="tel" inputMode="tel" value={phone}
                  onChange={event => setPhone(event.target.value.replace(/[^\d+\s\-()]/g, ''))}
                  placeholder="10-digit mobile number (e.g. 9876543210)"
                  className="mt-1 w-full rounded-xl border border-[#062B2A]/25 bg-white p-3 text-[#2C4643] placeholder:text-[#546C68]/60 outline-none focus:border-[#0B7268]" autoComplete="tel" />
              </label>
              <label className="block text-sm font-medium text-[#062B2A]">Address
                <textarea required minLength={5} maxLength={300} value={address} onChange={event => setAddress(event.target.value)}
                  placeholder="House/Flat no., street, landmark, area"
                  className="mt-1 w-full rounded-xl border border-[#062B2A]/25 bg-white p-3 text-[#2C4643] placeholder:text-[#546C68]/60 outline-none focus:border-[#0B7268]" autoComplete="street-address" />
              </label>
              <label className="block text-sm font-medium text-[#062B2A]">City
                <input required minLength={2} maxLength={80} value={city} onChange={event => setCity(event.target.value)}
                  placeholder="e.g. Vijayawada"
                  className="mt-1 w-full rounded-xl border border-[#062B2A]/25 bg-white p-3 text-[#2C4643] placeholder:text-[#546C68]/60 outline-none focus:border-[#0B7268]" autoComplete="address-level2" />
              </label>
              <label className="block text-sm font-medium text-[#062B2A]">Payment
                <select value={payment} onChange={event => setPayment(event.target.value)} className="mt-1 w-full rounded-xl border border-[#062B2A]/25 bg-white p-3 text-[#2C4643] outline-none focus:border-[#0B7268]">
                  <option value="in_store_pickup">Pay at the store</option>
                  {paymentReady?.configured&&<option value="card">Pay online with Razorpay{paymentReady.mode==='test'?' (test mode)':''}</option>}<option value="cod">Pay on delivery</option>
                </select>
              </label>
            </section>
            <section className="nd-3d-surface space-y-4 rounded-2xl p-6">
              <h2 className="font-bold text-[#062B2A]">Your items</h2>
              {items.map(item => (
                <div key={item.id} className="flex justify-between gap-4 border-b border-[#062B2A]/20 pb-4 text-sm">
                  <div><p className="font-semibold text-[#062B2A]">{item.product.name}</p><p className="text-[#546C68]">{item.product.business.name} · Qty {item.quantity}</p></div>
                  <p className="font-semibold text-[#0B7268]">₹{((item.variant?.priceInr ?? item.product.indicativePrice) * item.quantity).toLocaleString('en-IN')}</p>
                </div>
              ))}
              <label className="block text-sm text-[#062B2A]">Coupon code, optional
                <input value={coupon} onChange={event => setCoupon(event.target.value)} placeholder="e.g. LOCAL25" className="mt-1 w-full rounded-xl border border-[#062B2A]/20 bg-white p-3 text-[#062B2A] outline-none focus:border-[#0B7268]" />
              </label>
              <p className="flex justify-between font-bold text-base"><span>Subtotal</span><span className="text-[#0B7268]">₹{subtotal.toLocaleString('en-IN')}</span></p>
              <p className="text-xs text-[#546C68]">Availability, prices and any coupon discount are verified when you reserve.</p>
              <button disabled={placing} className="nd-3d-btn w-full rounded-xl p-3.5 font-bold disabled:opacity-50 cursor-pointer">
                {placing ? 'Placing your order…' : payment === 'card' ? 'Pay securely' : 'Place order'}
              </button>
            </section>
          </form>
        )}
      </main>
      <Footer />
    </div>
  );
}
