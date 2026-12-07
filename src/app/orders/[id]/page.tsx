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
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-5 px-4 py-10">
        <Link href="/orders" className="font-semibold text-brand-600">Back to my orders</Link>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        {loading && <p>Loading order…</p>}
        {order && (
          <article className="space-y-6 rounded-2xl border bg-white p-7">
            <header>
              <h1 className="text-2xl font-extrabold text-navy-900">{order.orderNumber}</h1>
              <p className="mt-2 capitalize">{order.orderStatus.replaceAll('_', ' ')} · Payment {order.paymentStatus}</p>
              <p className="mt-2 text-sm text-slate-600">{order.deliveryAddress}, {order.city}</p>
            </header>
            {order.items.map(item => (
              <div key={item.id} className="flex justify-between gap-4 border-b pb-3">
                <p>{item.title} × {item.quantity}</p>
                <p>₹{(item.unitPrice * item.quantity).toLocaleString('en-IN')}</p>
              </div>
            ))}
            <p className="text-lg font-bold">Total ₹{order.totalInr.toLocaleString('en-IN')}</p>
            {order.paymentMethod==='card'&&['pending','failed'].includes(order.paymentStatus)&&order.orderStatus!=='cancelled'&&<PayOrdersButton orderIds={[order.id]} onPaid={()=>window.location.reload()}/>}
            {order.orderStatus==='delivered'&&<ReviewForm orderId={order.id}/>}
            <section className="space-y-3">
              <h2 className="font-bold text-navy-900">Status history</h2>
              {[...order.history].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map(entry => (
                <div key={entry.id} className="rounded-xl bg-slate-50 p-3 text-sm">
                  <p className="font-semibold capitalize">{entry.newStatus.replaceAll('_', ' ')}</p>
                  <p>{entry.note}</p>
                  <time className="text-xs text-slate-500">{new Date(entry.createdAt).toLocaleString()}</time>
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
