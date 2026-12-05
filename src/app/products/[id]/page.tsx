'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle,
  Store,
  MessageSquare,
  CreditCard,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BookingModal from '@/components/BookingModal';
import { openRazorpayCheckout } from '@/lib/razorpayCheckout';

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const rawId = Array.isArray(params.id) ? params.id[0] : params.id;
  const productId = decodeURIComponent(rawId || '');

  const [product, setProduct] = useState<any>(null);
  const [retailer, setRetailer] = useState<any>(null);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [payStatus, setPayStatus] = useState<{
    type: 'idle' | 'processing' | 'success' | 'failed' | 'pending';
    message?: string;
    paymentId?: string;
    orderNumber?: string;
  }>({ type: 'idle' });

  useEffect(() => {
    fetch('/api/sync/discovery', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        setDbConnected(Boolean(json.dbConnected));
        const prods = Array.isArray(json.products) ? json.products : [];
        const shops = Array.isArray(json.retailers) ? json.retailers : [];
        const found = prods.find((p: any) => p.id === productId);
        if (found) {
          setProduct(found);
          setRetailer(shops.find((s: any) => s.id === found.retailer_id) || null);
        }
      })
      .catch(() => setDbConnected(false))
      .finally(() => setLoading(false));
  }, [productId]);

  const handlePayNow = async () => {
    if (!product) return;
    setPayStatus({ type: 'processing', message: 'Creating verified Razorpay order...' });
    try {
      const res = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [{ productId: product.id, quantity: qty }],
          paymentMethod: 'upi',
          shippingAddress: {
            customerName: 'Verified Customer',
            customerPhone: '9848000000',
            addressLine: retailer?.address_line || 'Vijayawada, Andhra Pradesh',
            city: retailer?.city || 'Vijayawada',
          },
        }),
      });
      const orderJson = await res.json();
      if (res.status === 401) {
        router.push('/login');
        return;
      }
      if (!res.ok || !orderJson.razorpayOrderId) {
        setPayStatus({ type: 'failed', message: orderJson.error || 'Could not initialize payment.' });
        return;
      }

      await openRazorpayCheckout({
        key: orderJson.keyId,
        name: 'Needora Verified Store',
        description: `${product.product_name} (Qty: ${qty})`,
        currency: 'INR',
        amount: orderJson.amountPaise,
        order_id: orderJson.razorpayOrderId,
        prefill: orderJson.prefill,
        onSuccess: async (rzpRes) => {
          setPayStatus({ type: 'processing', message: 'Verifying Razorpay signature & capture status...' });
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
            setPayStatus({
              type: 'success',
              message: `Paid ₹${vJson.amountInr.toLocaleString('en-IN')} cleanly!`,
              paymentId: vJson.razorpayPaymentId,
              orderNumber: vJson.orderNumber,
            });
          } else if (vRes.status === 202) {
            setPayStatus({
              type: 'pending',
              message: vJson.message || 'Payment authorized and awaiting capture.',
              orderNumber: orderJson.orderNumber,
            });
          } else {
            setPayStatus({ type: 'failed', message: vJson.error || 'Signature verification failed.' });
          }
        },
        onFailure: (err) => setPayStatus({ type: 'failed', message: err.description || 'Payment failed.' }),
        onDismiss: () => setPayStatus({ type: 'failed', message: 'Checkout window closed before payment.' }),
      });
    } catch {
      setPayStatus({ type: 'failed', message: 'Unable to initiate Razorpay payment.' });
    }
  };

  const title = product?.product_name || productId.replace(/[-_]/g, ' ');
  const imgUrl =
    Array.isArray(product?.image_paths) && product.image_paths[0]
      ? product.image_paths[0]
      : 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Header />
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <Link href="/products" className="hover:text-blue-600 flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Products
          </Link>
          <span className="text-slate-400">Item Ref: {productId}</span>
        </div>

        {payStatus.type === 'processing' && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs font-bold text-[#101A43] flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-[#FF681E]" /> {payStatus.message}
          </div>
        )}
        {payStatus.type === 'success' && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 space-y-1">
            <p className="font-extrabold text-sm text-[#16865C]">
              Payment Verified! Order #{payStatus.orderNumber}
            </p>
            <p>
              {payStatus.message} · Razorpay ID: <code className="font-mono">{payStatus.paymentId}</code>
            </p>
            <Link href="/profile/transactions" className="font-bold underline text-[#101A43]">
              View Transaction History &rarr;
            </Link>
          </div>
        )}
        {payStatus.type === 'failed' && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-800 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" /> {payStatus.message}
          </div>
        )}

        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs grid grid-cols-1 md:grid-cols-2 gap-8 p-6 sm:p-10">
          <div className="h-80 sm:h-96 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 relative">
            <img src={imgUrl} alt={title} className="w-full h-full object-cover" />
            <span className="absolute top-4 left-4 bg-[#101A43] text-white text-[10px] font-extrabold uppercase px-3 py-1 rounded-full">
              {product?.category || 'Local Catalog'}
            </span>
          </div>

          <div className="flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div>
                <span className="text-xs font-bold text-[#FF681E] uppercase tracking-wider">
                  {retailer?.business_name || 'Verified Needora Retailer'}
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101A43] mt-1">{title}</h1>
                {product ? (
                  <div className="mt-2 flex items-baseline gap-2.5">
                    <span className="text-2xl font-extrabold text-[#101A43]">
                      ₹{Number(product.base_price).toLocaleString('en-IN')}
                    </span>
                    {product.mrp && Number(product.mrp) > Number(product.base_price) && (
                      <span className="text-sm text-slate-400 line-through">
                        ₹{Number(product.mrp).toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>
                ) : (
                  !loading && (
                    <p className="mt-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      {dbConnected === false
                        ? 'Connect Supabase database to load live product pricing for Razorpay Checkout.'
                        : 'This listing ID was not found in the active Supabase catalog.'}
                    </p>
                  )
                )}
              </div>

              {product?.description && (
                <p className="text-xs text-slate-600 leading-relaxed">{product.description}</p>
              )}

              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>Server-verified INR pricing &amp; Razorpay Test Mode Checkout</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Or send a free store enquiry before buying</span>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-100">
              {product && (
                <div className="flex items-center gap-3">
                  <label className="text-xs font-bold text-[#101A43]">Qty:</label>
                  <select
                    value={qty}
                    onChange={(e) => setQty(Number(e.target.value))}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void handlePayNow()}
                    disabled={payStatus.type === 'processing'}
                    className="flex-1 py-3 bg-[#FF681E] hover:bg-[#F15A16] text-white font-bold text-xs sm:text-sm rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>
                      Pay Now ₹{(Number(product.base_price) * qty).toLocaleString('en-IN')}
                    </span>
                  </button>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEnquiryModalOpen(true)}
                  className="flex-1 py-2.5 bg-[#101A43] hover:bg-[#18275B] text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" /> Request Quote
                </button>
                {product && (
                  <Link
                    href={`/checkout?productId=${encodeURIComponent(product.id)}&qty=${qty}`}
                    className="flex-1 py-2.5 border border-slate-300 hover:border-[#101A43] text-[#101A43] text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5"
                  >
                    <Store className="w-4 h-4" /> Full Checkout Page
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <BookingModal
        isOpen={enquiryModalOpen}
        serviceName={title}
        businessName={retailer?.business_name || 'Needora Store'}
        category={product?.category || 'Local Catalog'}
        onClose={() => setEnquiryModalOpen(false)}
        onOrderPlaced={() => setEnquiryModalOpen(false)}
      />

      <Footer />
    </div>
  );
}
