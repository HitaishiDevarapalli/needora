'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CreditCard, MapPin, ShieldCheck, Tag, CheckCircle2, Smartphone, Banknote, Store } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const DEMO_ITEMS = [
  { id: 'prod-1', title: 'Daikin 1.5 Ton 5-Star Inverter Split AC', price: 39490, quantity: 1, sellerName: 'Vijay Digitals - Benz Circle' },
  { id: 'prod-2', title: 'V-Guard Digi 200 Smart Stabilizer', price: 3490, quantity: 1, sellerName: 'Vijay Digitals - Benz Circle' },
];

export default function CheckoutPage() {
  const router = useRouter();
  const [customerName, setCustomerName] = useState('Suresh Babu');
  const [customerPhone, setCustomerPhone] = useState('9848011223');
  const [address, setAddress] = useState('Flat 402, Sri Sai Towers, Benz Circle, Vijayawada - 520010');
  const [couponCode, setCouponCode] = useState('NEEDORA10');
  const [appliedDiscount, setAppliedDiscount] = useState(4298);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking' | 'cod' | 'in_store_pickup'>('upi');
  const [placing, setPlacing] = useState(false);

  const subtotal = DEMO_ITEMS.reduce((s, x) => s + x.price * x.quantity, 0);
  const total = Math.max(0, subtotal - appliedDiscount);

  const applyCoupon = () => {
    const clean = couponCode.trim().toUpperCase();
    if (clean === 'NEEDORA10') setAppliedDiscount(Math.round(subtotal * 0.1));
    else if (clean === 'LOCAL500') setAppliedDiscount(500);
    else if (clean === 'WELCOME250') setAppliedDiscount(250);
    else setAppliedDiscount(0);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlacing(true);
    try {
      const res = await fetch('/api/commerce/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: DEMO_ITEMS,
          couponCode,
          paymentMethod,
          customerName,
          customerPhone,
          shippingAddress: { addressLine: address },
        }),
      });
      const data = await res.json();
      if (data.success && data.order) {
        const prev = JSON.parse(localStorage.getItem('needora_orders_v4') || '[]');
        localStorage.setItem('needora_orders_v4', JSON.stringify([data.order, ...prev]));
        router.push(`/orders/${data.order.orderNumber}`);
      }
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <h1 className="font-display text-2xl md:text-3xl font-extrabold text-[#101A43] mb-6">
          Secure Checkout &amp; Local Fulfilment
        </h1>

        <form onSubmit={handlePlaceOrder} className="grid gap-6 lg:grid-cols-3">
          {/* Left Column: Address & Payment */}
          <div className="lg:col-span-2 space-y-5">
            <section className="rounded-3xl border border-[#E8EAF0] bg-white p-6 space-y-4 shadow-sm">
              <h2 className="font-display text-base font-extrabold text-[#101A43] flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#FF681E]" /> 1. Delivery or Pickup Contact Details
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Recipient Full Name"
                  className="rounded-xl border border-[#E8EAF0] px-3.5 py-2.5 text-sm outline-none focus:border-[#101A43]"
                />
                <input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+91 Mobile Number"
                  className="rounded-xl border border-[#E8EAF0] px-3.5 py-2.5 text-sm outline-none focus:border-[#101A43]"
                />
              </div>
              <textarea
                rows={2}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-[#E8EAF0] p-3 text-sm outline-none focus:border-[#101A43]"
              />
            </section>

            <section className="rounded-3xl border border-[#E8EAF0] bg-white p-6 space-y-4 shadow-sm">
              <h2 className="font-display text-base font-extrabold text-[#101A43] flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-[#FF681E]" /> 2. Payment Method
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { key: 'upi', label: 'UPI (GPay / PhonePe / Paytm)', icon: Smartphone },
                  { key: 'card', label: 'Credit / Debit Card', icon: CreditCard },
                  { key: 'cod', label: 'Cash / Pay on Delivery', icon: Banknote },
                  { key: 'in_store_pickup', label: 'Reserve & Pay at Store Counter', icon: Store },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = paymentMethod === m.key;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setPaymentMethod(m.key as typeof paymentMethod)}
                      className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-left text-xs font-bold transition ${
                        active
                          ? 'border-[#101A43] bg-[#F0EEFF] text-[#101A43]'
                          : 'border-[#E8EAF0] bg-white text-[#70778A]'
                      }`}
                    >
                      <Icon className="h-4 w-4 text-[#FF681E] shrink-0" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right Column: Order Summary */}
          <aside className="rounded-3xl border border-[#E8EAF0] bg-white p-6 h-fit space-y-4 shadow-sm">
            <h2 className="font-display text-lg font-extrabold text-[#101A43]">Order Summary</h2>
            <div className="divide-y divide-[#E8EAF0]">
              {DEMO_ITEMS.map((item) => (
                <div key={item.id} className="py-3 flex justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold text-[#101A43]">{item.title}</p>
                    <p className="text-[#70778A]">Qty: {item.quantity} · {item.sellerName}</p>
                  </div>
                  <span className="font-extrabold text-[#151B35]">
                    ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2">
              <div className="flex flex-1 items-center rounded-xl border border-[#E8EAF0] px-3">
                <Tag className="mr-2 h-3.5 w-3.5 text-[#FF681E]" />
                <input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Coupon (NEEDORA10)"
                  className="w-full py-2 text-xs font-mono uppercase outline-none"
                />
              </div>
              <button
                type="button"
                onClick={applyCoupon}
                className="rounded-xl bg-[#101A43] px-3.5 py-2 text-xs font-bold text-white"
              >
                Apply
              </button>
            </div>

            <div className="space-y-1.5 border-t border-[#E8EAF0] pt-3 text-xs">
              <div className="flex justify-between text-[#70778A]">
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-[#16865C] font-bold">
                <span>Coupon Discount</span>
                <span>- ₹{appliedDiscount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-[#70778A]">
                <span>Local Delivery / Pickup</span>
                <span className="font-bold text-[#16865C]">FREE</span>
              </div>
              <div className="flex justify-between border-t border-[#E8EAF0] pt-2 text-base font-extrabold text-[#101A43]">
                <span>Payable Total</span>
                <span>₹{total.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={placing}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF681E] hover:bg-[#F15A16] px-5 py-3.5 text-sm font-bold text-white shadow-sm"
            >
              <CheckCircle2 className="h-4 w-4" />
              {placing ? 'Confirming Order…' : 'Place Verified Order'}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#70778A]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#16865C]" /> Protected by Needora Buyer Verification
            </p>
          </aside>
        </form>
      </main>
      <Footer />
    </div>
  );
}
