'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { navigateBackSafely } from '@/lib/navigation';

interface OrderSummary {
  id: string; orderNumber: string; createdAt: string; totalInr: number;
  paymentMethod: string; paymentStatus: string; orderStatus: string;
  items: Array<{ title: string; quantity: number }>;
}

export default function OrdersHistoryPage() {
  const router = useRouter();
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
    <div className="premium-site min-h-screen text-[#0B1830] flex flex-col">
      <Header />
      <main className="nd-perspective mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-xs font-semibold">
            <button
              type="button"
              onClick={() => navigateBackSafely(router, '/')}
              className="text-[#0B1830] hover:text-[#2563EB] transition-colors cursor-pointer"
            >
              ← Back
            </button>
            <Link href="/profile" className="text-[#64748B] hover:text-[#0B1830]">Customer Account</Link>
            <Link href="/shops" className="text-[#2563EB] hover:underline">Browse Stores</Link>
          </div>
          <Link href="/products" className="text-xs font-semibold text-[#2563EB] underline">Browse products</Link>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B1830]">My orders</h1>
        {error && <p role="alert" className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-blue-800">{error}</p>}
        {loading ? <p className="text-[#64748B]">Loading orders…</p> : !error && orders.length === 0 && (
          <div className="nd-3d-surface rounded-2xl p-8 text-center space-y-3">
            <p className="text-[#0B1830]">You have no saved orders yet.</p>
            <Link href="/products" className="premium-button inline-flex">Browse local products</Link>
          </div>
        )}
        {orders.map(order => (
          <article key={order.id} className="nd-3d-card flex flex-wrap justify-between gap-5 rounded-2xl p-6">
            <div>
              <h2 className="font-bold text-[#0B1830] text-lg">{order.orderNumber}</h2>
              <p className="text-sm text-[#64748B]">{new Date(order.createdAt).toLocaleString()}</p>
              <p className="mt-2 text-sm text-[#0B1830]">{order.items.map(item => item.title + ' × ' + item.quantity).join(', ')}</p>
              <p className="mt-2 text-xs uppercase tracking-wide text-[#2563EB] font-semibold">{order.orderStatus.replaceAll('_', ' ')} · Payment {order.paymentStatus.replaceAll('_', ' ')}</p>
            </div>
            <div className="space-y-2 text-right">
              <p className="font-bold text-lg text-[#2563EB]">₹{order.totalInr.toLocaleString('en-IN')}</p>
              <Link href={'/orders/' + order.orderNumber} className="inline-block rounded-lg border border-[#0B1830]/20 bg-[#F5F8FC] px-3 py-1.5 text-xs font-semibold text-[#0B1830] hover:bg-[#EAF3FF]/60">View order →</Link>
            </div>
          </article>
        ))}
      </main>
      <Footer />
    </div>
  );
}
