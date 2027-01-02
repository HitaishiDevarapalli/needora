'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { rememberOrders } from '@/components/orders/recentOrders';
import { payment } from '@/components/orders/payment';
import AccountShell, { Nothing, StatusTag, Trouble, accountButtonLight } from '@/components/app/AccountShell';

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
      rememberOrders(data.orders);
      setOrders(data.orders);
    }).catch(error => {
      if (!controller.signal.aborted) setError(error.message);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, []);

  return (
    <AccountShell title="Orders" subtitle="Track what you’ve bought from local shops.">
      {error && <Trouble>{error}</Trouble>}
      {loading && <p role="status" className="text-[#546C68]">Loading orders…</p>}
      {!loading && !error && !orders.length && <Nothing title="No orders yet" text="When you buy from a shop, you can follow the order here." href="/products" action="Browse products" />}
      <ul className="space-y-4">
        {orders.map(order => (
          <li key={order.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#DAE5E1] p-5">
            <div className="min-w-0 flex-1 basis-64">
              <h2 className="font-bold">{order.items.map(item => `${item.title} × ${item.quantity}`).join(', ')}</h2>
              <p className="mt-1 text-[15px] text-[#546C68]">{order.orderNumber} · {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
              <p className="mt-2.5 flex flex-wrap items-center gap-2 text-[15px] text-[#546C68]"><StatusTag status={order.orderStatus} /> {payment(order)}</p>
            </div>
            <div className="flex items-center gap-4">
              <p className="text-lg font-bold tabular-nums">₹{order.totalInr.toLocaleString('en-IN')}</p>
              <Link prefetch href={'/orders/' + order.orderNumber} className={accountButtonLight}>View order</Link>
            </div>
          </li>
        ))}
      </ul>
    </AccountShell>
  );
}
