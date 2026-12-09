'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

interface OrderSummary {
  id: string; orderNumber: string; createdAt: string; totalInr: number;
  paymentMethod: string; paymentStatus: string; orderStatus: string;
  items: Array<{ title: string; quantity: number }>;
}

export default function OrdersHistoryPage() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/orders', { cache: 'no-store', signal: controller.signal }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load orders.');
      setOrders(data.orders);
    }).catch(error => {
      if (!controller.signal.aborted) setError(error.message);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, []);

  return (
    <div className="premium-site min-h-screen bg-[#F3EBDD] text-[#292D29] flex flex-col">
      <Header />
      <main className="nd-perspective mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-xs font-semibold">
            <Link href="/profile" className="text-[#87966A] hover:text-[#244B38]">← Back to Account</Link>
            <Link href="/shops" className="text-[#244B38] hover:underline">Browse Stores</Link>
          </div>
          <Link href="/products" className="text-xs font-semibold text-[#244B38] underline">Browse products</Link>
        </div>
        <h1 className="text-2xl font-extrabold text-[#292D29]">My orders</h1>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        {loading ? <p>Loading orders…</p> : !error && orders.length === 0 && <p>You have no saved orders.</p>}
        {orders.map(order => (
          <article key={order.id} className="flex flex-wrap justify-between gap-5 rounded-2xl border bg-white p-6">
            <div>
              <h2 className="font-bold text-navy-900">{order.orderNumber}</h2>
              <p className="text-sm text-slate-500">{new Date(order.createdAt).toLocaleString()}</p>
              <p className="mt-2 text-sm">{order.items.map(item => item.title + ' × ' + item.quantity).join(', ')}</p>
              <p className="mt-2 text-sm capitalize">{order.orderStatus.replaceAll('_', ' ')} · Payment {order.paymentStatus}</p>
            </div>
            <div className="space-y-2">
              <p className="font-bold">₹{order.totalInr.toLocaleString('en-IN')}</p>
              <Link href={'/orders/' + order.orderNumber} className="block font-semibold text-brand-600">View order</Link>
            </div>
          </article>
        ))}
      </main>
      <Footer />
    </div>
  );
}
