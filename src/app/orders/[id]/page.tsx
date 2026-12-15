'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import PayOrdersButton from '@/components/PayOrdersButton';
import ReviewForm from '@/components/ReviewForm';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

interface OrderDetail {
  id:string;paymentMethod:string;orderNumber: string; orderStatus: string; paymentStatus: string; totalInr: number;
  deliveryAddress: string; city: string;
  items: Array<{ id: string; title: string; quantity: number; unitPrice: number }>;
  history: Array<{ id: string; newStatus: string; note: string; createdAt: string }>;
}

export default function OrderTrackingDetailPage() {
  const params = useParams();
  const id = String(params.id || '');
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setOrder(null);
    const key = /^[0-9a-f-]{36}$/i.test(id) ? 'id' : 'orderNumber';
    fetch('/api/orders?' + key + '=' + encodeURIComponent(id), { cache: 'no-store', signal: controller.signal }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load order.');
      if (!data.orders.length) throw new Error('Order not found in your account.');
      setOrder(data.orders[0]);
      setError('');
    }).catch(error => {
      if (!controller.signal.aborted) setError(error.message);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [id]);

  return (
    <div className="premium-site min-h-screen text-[#ecfdf5] flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-5 px-4 py-10">
        <Link href="/orders" className="text-xs font-semibold text-[#34d399] hover:underline">← Back to my orders</Link>
        {error && <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-500/15 p-3 text-rose-200">{error}</p>}
        {loading && <p className="text-[#9ecbb5]">Loading order…</p>}
        {order && (
          <article className="nd-3d-surface space-y-6 rounded-3xl p-7">
            <header>
              <h1 className="text-2xl font-extrabold text-[#ecfdf5]">{order.orderNumber}</h1>
              <p className="mt-2 capitalize text-sm font-semibold text-[#34d399]">{order.orderStatus.replaceAll('_', ' ')} · Payment {order.paymentStatus.replaceAll('_', ' ')}</p>
              <p className="mt-2 text-sm text-[#9ecbb5]">{order.deliveryAddress}, {order.city}</p>
            </header>
            {order.items.map(item => (
              <div key={item.id} className="flex justify-between gap-4 border-b border-emerald-400/20 pb-3 text-sm">
                <p className="text-[#ecfdf5]">{item.title} × {item.quantity}</p>
                <p className="font-semibold text-[#34d399]">₹{(item.unitPrice * item.quantity).toLocaleString('en-IN')}</p>
              </div>
            ))}
            <p className="text-lg font-bold text-[#ecfdf5]">Total <span className="text-[#34d399]">₹{order.totalInr.toLocaleString('en-IN')}</span></p>
            {order.paymentMethod==='card'&&['pending','failed'].includes(order.paymentStatus)&&order.orderStatus!=='cancelled'&&<PayOrdersButton orderIds={[order.id]} onPaid={()=>window.location.reload()}/>}
            {order.orderStatus==='delivered'&&<ReviewForm orderId={order.id}/>}
            <section className="space-y-3">
              <h2 className="font-bold text-[#ecfdf5]">Status history</h2>
              {[...order.history].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map(entry => (
                <div key={entry.id} className="rounded-xl border border-emerald-400/20 bg-white/[0.04] p-3.5 text-sm">
                  <p className="font-semibold capitalize text-[#34d399]">{entry.newStatus.replaceAll('_', ' ')}</p>
                  <p className="text-[#c8e7d7]">{entry.note}</p>
                  <time className="text-xs text-[#9ecbb5]">{new Date(entry.createdAt).toLocaleString()}</time>
                </div>
              ))}
            </section>
          </article>
        )}
      </main>
      <Footer />
    </div>
  );
}
