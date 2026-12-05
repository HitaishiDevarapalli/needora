'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  CreditCard,
  MapPin,
  ShieldCheck,
  Tag,
  CheckCircle2,
  Smartphone,
  Banknote,
  Store,
  AlertCircle,
  Clock,
  Loader2,
  Landmark,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { openRazorpayCheckout } from '@/lib/razorpayCheckout';
import { getStoredCustomerLocation } from '@/lib/preferences';

interface CheckoutLineItem {
  productId: string;
  title: string;
  priceInr: number;
  quantity: number;
  sellerName: string;
}

type PaymentUiState =
  | { stage: 'idle' }
  | { stage: 'processing'; message: string }
  | { stage: 'success'; orderNumber: string; paymentId: string; amountInr: number; method: string }
  | { stage: 'pending'; orderNumber: string; message: string }
  | { stage: 'failed'; message: string };

function CheckoutContent() {
  const searchParams = useSearchParams();
  const productIdParam = searchParams.get('productId');
  const qtyParam = Math.max(1, Math.min(20, Number(searchParams.get('qty') || 1)));

  const [items, setItems] = useState<CheckoutLineItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Vijayawada');
  const [couponCode, setCouponCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking' | 'cod' | 'in_store_pickup'>('upi');
  const [paymentUi, setPaymentUi] = useState<PaymentUiState>({ stage: 'idle' });

  useEffect(() => {
    const savedLoc = getStoredCustomerLocation();
    if (savedLoc?.formattedAddress) setAddress(savedLoc.formattedAddress);
    if (savedLoc?.city) setCity(savedLoc.city);

    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((s) => {
        if (s?.authenticated && s.session) {
          setCustomerName(s.session.name || '');
          setCustomerPhone(s.session.phone || '');
        }
      })
      .catch(() => {});

    fetch('/api/sync/discovery', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        setDbConnected(Boolean(json.dbConnected));
        const prods = Array.isArray(json.products) ? json.products : [];
        const shops = new Map<string, any>(
          (Array.isArray(json.retailers) ? json.retailers : []).map((r: any) => [r.id, r])
        );
        if (productIdParam) {
          const hit = prods.find((p: any) => p.id === productIdParam);
          if (hit) {
            setItems([
              {
                productId: hit.id,
                title: hit.product_name,
                priceInr: Number(hit.base_price),
                quantity: qtyParam,
                sellerName: shops.get(hit.retailer_id)?.business_name || 'Verified Needora Store',
              },
            ]);
          }
        } else if (prods.length > 0) {
          const first = prods[0];
          setItems([
            {
              productId: first.id,
              title: first.product_name,
              priceInr: Number(first.base_price),
              quantity: 1,
              sellerName: shops.get(first.retailer_id)?.business_name || 'Verified Needora Store',
            },
          ]);
        }
      })
      .catch(() => setDbConnected(false))
      .finally(() => setLoadingItems(false));
  }, [productIdParam, qtyParam]);

  const subtotal = items.reduce((s, x) => s + x.priceInr * x.quantity, 0);

  const handlePayNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      setPaymentUi({ stage: 'failed', message: 'No active DB product selected for payment.' });
      return;
    }

    if (paymentMethod === 'cod' || paymentMethod === 'in_store_pickup') {
      setPaymentUi({ stage: 'processing', message: 'Recording store reservation order...' });
      try {
        const res = await fetch('/api/commerce/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: items.map((i) => ({
              id: i.productId,
              title: i.title,
              price: i.priceInr,
              quantity: i.quantity,
              sellerName: i.sellerName,
            })),
            couponCode,
            paymentMethod,
            customerName,
            customerPhone,
            shippingAddress: { addressLine: address, city },
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setPaymentUi({ stage: 'failed', message: data.error || 'Could not place order.' });
          return;
        }
        setPaymentUi({
          stage: 'pending',
          orderNumber: data.order.orderNumber,
          message:
            paymentMethod === 'cod'
              ? 'Order placed with Cash on Delivery (payment pending delivery collection).'
              : 'Reserved for direct payment at the local store counter.',
        });
      } catch {
        setPaymentUi({ stage: 'failed', message: 'Network error placing order.' });
      }
      return;
    }

    // Razorpay Online Payment Flow (UPI / Card / NetBanking)
    setPaymentUi({ stage: 'processing', message: 'Creating authoritative Razorpay order...' });
    try {
      const res = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          couponCode,
          paymentMethod,
          shippingAddress: {
            customerName: customerName || 'Needora Customer',
            customerPhone: customerPhone || '9848000000',
            addressLine: address || 'Local Delivery Address',
            city: city || 'Vijayawada',
          },
        }),
      });
      const orderJson = await res.json();
      if (res.status === 401) {
        window.location.href = '/login';
        return;
      }
      if (!res.ok || !orderJson.razorpayOrderId) {
        setPaymentUi({
          stage: 'failed',
          message: orderJson.error || 'Unable to create Razorpay Test Mode order.',
        });
        return;
      }

      setPaymentUi({ stage: 'processing', message: 'Waiting for Razorpay Test Mode payment completion...' });

      await openRazorpayCheckout({
        key: orderJson.keyId,
        name: 'Needora Local Marketplace',
        description: `Order #${orderJson.orderNumber}`,
        currency: 'INR',
        amount: orderJson.amountPaise,
        order_id: orderJson.razorpayOrderId,
        prefill: orderJson.prefill,
        onSuccess: async (rzpRes) => {
          setPaymentUi({ stage: 'processing', message: 'Verifying payment signature & capture status...' });
          const vRes = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_order_id: rzpRes.razorpay_order_id || orderJson.razorpayOrderId,
              razorpay_payment_id: rzpRes.razorpay_payment_id,
              razorpay_signature: rzpRes.razorpay_signature,
            }),
          });
          const vJson = await vRes.json();
          if (vRes.ok && vJson.verified) {
            setPaymentUi({
              stage: 'success',
              orderNumber: vJson.orderNumber || orderJson.orderNumber,
              paymentId: vJson.razorpayPaymentId || rzpRes.razorpay_payment_id,
              amountInr: vJson.amountInr || orderJson.amountInr,
              method: vJson.paymentMethod || paymentMethod,
            });
          } else if (vRes.status === 202 || vJson.status === 'pending') {
            setPaymentUi({
              stage: 'pending',
              orderNumber: orderJson.orderNumber,
              message: vJson.message || 'Payment is awaiting bank/webhook capture confirmation.',
            });
          } else {
            setPaymentUi({
              stage: 'failed',
              message: vJson.error || 'Payment verification failed on the server.',
            });
          }
        },
        onFailure: (err) => {
          setPaymentUi({
            stage: 'failed',
            message: err.description || 'Payment failed inside Razorpay Checkout.',
          });
        },
        onDismiss: () => {
          setPaymentUi({
            stage: 'failed',
            message: 'Checkout was closed before completing payment.',
          });
        },
      });
    } catch {
      setPaymentUi({ stage: 'failed', message: 'Unexpected payment gateway error.' });
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-extrabold text-[#101A43]">
            Secure Razorpay Checkout
          </h1>
          <p className="text-xs text-[#70778A]">
            Prices verified server-side from Supabase · Test Mode Checkout
          </p>
        </div>
        <Link
          href="/profile/transactions"
          className="text-xs font-bold text-[#FF681E] hover:underline"
        >
          View Transaction History &rarr;
        </Link>
      </div>

      {/* Explicit Payment State Screens */}
      {paymentUi.stage === 'processing' && (
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 flex items-center gap-3 text-xs font-bold text-[#101A43]">
          <Loader2 className="h-5 w-5 animate-spin text-[#FF681E]" />
          <span>{paymentUi.message}</span>
        </div>
      )}

      {paymentUi.stage === 'success' && (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#16865C] font-extrabold text-lg">
            <CheckCircle2 className="h-6 w-6" /> Payment Successful &amp; Verified!
          </div>
          <p className="text-xs text-emerald-900">
            Order <strong>#{paymentUi.orderNumber}</strong> confirmed · Amount:{' '}
            <strong>₹{paymentUi.amountInr.toLocaleString('en-IN')}</strong> · Method:{' '}
            <span className="uppercase">{paymentUi.method}</span> · Payment ID:{' '}
            <code className="font-mono">{paymentUi.paymentId}</code>
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href={`/orders/${paymentUi.orderNumber}`}
              className="rounded-xl bg-[#101A43] px-4 py-2 text-xs font-bold text-white"
            >
              Track Order &rarr;
            </Link>
            <Link
              href="/profile/transactions"
              className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-bold text-[#16865C]"
            >
              View in Transactions
            </Link>
          </div>
        </div>
      )}

      {paymentUi.stage === 'pending' && (
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 space-y-2">
          <div className="flex items-center gap-2 text-amber-800 font-extrabold text-base">
            <Clock className="h-5 w-5" /> Payment Pending / Order Recorded
          </div>
          <p className="text-xs text-amber-900">
            Order <strong>#{paymentUi.orderNumber}</strong>: {paymentUi.message}
          </p>
          <Link
            href="/profile/transactions"
            className="inline-block text-xs font-bold text-amber-900 underline"
          >
            Check Transaction Status &rarr;
          </Link>
        </div>
      )}

      {paymentUi.stage === 'failed' && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-red-900">Payment Could Not Be Completed</p>
            <p className="text-xs text-red-800">{paymentUi.message}</p>
          </div>
        </div>
      )}

      {!loadingItems && items.length === 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-xs text-amber-950 space-y-2">
          <p className="font-bold">
            {dbConnected === false
              ? 'Database not connected yet — live checkout requires real Supabase product prices (no hardcoded fake pricing).'
              : 'No approved in-stock product found to checkout right now.'}
          </p>
          <Link href="/products" className="inline-block font-bold text-[#101A43] underline">
            Browse Products Catalog &rarr;
          </Link>
        </div>
      )}

      <form onSubmit={handlePayNow} className="grid gap-6 lg:grid-cols-3">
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
                placeholder="Recipient Full Name *"
                className="rounded-xl border border-[#E8EAF0] px-3.5 py-2.5 text-sm outline-none focus:border-[#101A43]"
              />
              <input
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 Mobile Number *"
                className="rounded-xl border border-[#E8EAF0] px-3.5 py-2.5 text-sm outline-none focus:border-[#101A43]"
              />
            </div>
            <textarea
              rows={2}
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="House/Flat No, Street, Locality, City, Pincode *"
              className="w-full rounded-xl border border-[#E8EAF0] p-3 text-sm outline-none focus:border-[#101A43]"
            />
          </section>

          <section className="rounded-3xl border border-[#E8EAF0] bg-white p-6 space-y-4 shadow-sm">
            <h2 className="font-display text-base font-extrabold text-[#101A43] flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-[#FF681E]" /> 2. Payment Method
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { key: 'upi', label: 'UPI (Razorpay GPay / PhonePe / Test UPI)', icon: Smartphone },
                { key: 'card', label: 'Credit / Debit Card (Razorpay)', icon: CreditCard },
                { key: 'netbanking', label: 'NetBanking (Razorpay)', icon: Landmark },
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
                    className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-left text-xs font-bold transition cursor-pointer ${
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

        <aside className="rounded-3xl border border-[#E8EAF0] bg-white p-6 h-fit space-y-4 shadow-sm">
          <h2 className="font-display text-lg font-extrabold text-[#101A43]">Order Summary</h2>
          <div className="divide-y divide-[#E8EAF0]">
            {items.map((item) => (
              <div key={item.productId} className="py-3 flex justify-between gap-2 text-xs">
                <div>
                  <p className="font-bold text-[#101A43]">{item.title}</p>
                  <p className="text-[#70778A]">
                    Qty: {item.quantity} · {item.sellerName}
                  </p>
                </div>
                <span className="font-extrabold text-[#151B35]">
                  ₹{(item.priceInr * item.quantity).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center rounded-xl border border-[#E8EAF0] px-3">
            <Tag className="mr-2 h-3.5 w-3.5 text-[#FF681E]" />
            <input
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="Optional Promo Code"
              className="w-full py-2 text-xs font-mono uppercase outline-none"
            />
          </div>

          <div className="space-y-1.5 border-t border-[#E8EAF0] pt-3 text-xs">
            <div className="flex justify-between text-[#70778A]">
              <span>Listed Subtotal (DB Authoritative)</span>
              <span>₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between border-t border-[#E8EAF0] pt-2 text-base font-extrabold text-[#101A43]">
              <span>Payable Amount</span>
              <span>₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={paymentUi.stage === 'processing' || items.length === 0}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF681E] hover:bg-[#F15A16] px-5 py-3.5 text-sm font-bold text-white shadow-sm disabled:opacity-50 cursor-pointer"
          >
            <CheckCircle2 className="h-4 w-4" />
            {paymentUi.stage === 'processing'
              ? 'Processing...'
              : paymentMethod === 'cod' || paymentMethod === 'in_store_pickup'
              ? 'Confirm Store Reservation'
              : `Pay Now ₹${subtotal.toLocaleString('en-IN')}`}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#70778A]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#16865C]" /> Verified by Razorpay HMAC Signature
          </p>
        </aside>
      </form>
    </main>
  );
}

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      <Header />
      <Suspense fallback={<div className="flex-1 p-10 text-xs text-slate-500">Loading checkout...</div>}>
        <CheckoutContent />
      </Suspense>
      <Footer />
    </div>
  );
}
