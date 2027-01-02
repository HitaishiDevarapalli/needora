'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import PayOrdersButton from '@/components/PayOrdersButton';
import OrderSteps from '@/components/orders/OrderSteps';
import { ConfirmActionDialog } from '@/components/admin/AdminUiPrimitives';
import ReviewForm from '@/components/ReviewForm';
import { recentOrder, rememberOrders } from '@/components/orders/recentOrders';
import { payment } from '@/components/orders/payment';
import AccountShell, { StatusTag, Trouble } from '@/components/app/AccountShell';

interface OrderDetail {
  id:string;paymentMethod:string;orderNumber: string; orderStatus: string; paymentStatus: string; totalInr: number;
  deliveryAddress: string; city: string;
  items: Array<{ id: string; title: string; quantity: number; unitPrice: number }>;
  history: Array<{ id: string; newStatus: string; note: string; createdAt: string }>;
}

export default function OrderDetails() {
  const params = useParams();
  const id = String(params.id || '');
  const [order, setOrder] = useState<OrderDetail | null>(() => recentOrder(id));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!order);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const cancel = async () => {
    setBusy(true);
    setProblem('');
    try {
      const response = await fetch('/api/orders', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId: order!.id, status: 'cancelled', note: 'Cancelled by customer' }) });
      const body = await response.json().catch(() => null);
      if (response.ok) { const next = { ...order!, orderStatus: 'cancelled' }; rememberOrders([next]); setOrder(next); }
      else setProblem(body?.error || 'The order could not be cancelled. Please try again.');
    } catch { setProblem('We couldn’t reach Needora. Check your connection and try again.'); }
    setBusy(false);
    setAsking(false);
  };
  useEffect(() => {
    const controller = new AbortController();
    const known = recentOrder(id);
    setLoading(!known);
    setOrder(known);
    const key = /^[0-9a-f-]{36}$/i.test(id) ? 'id' : 'orderNumber';
    fetch('/api/orders?' + key + '=' + encodeURIComponent(id), { cache: 'no-store', signal: controller.signal }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load order.');
      if (!data.orders.length) throw new Error('Order not found in your account.');
      rememberOrders(data.orders);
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
    <AccountShell title={order ? `Order ${order.orderNumber}` : 'Order'} back="/orders">
        {error && <Trouble>{error}</Trouble>}
        {loading && <p className="text-[#546C68]">Loading order…</p>}
        {order && (
          <article className="space-y-6">
            <header>
              <p className="flex flex-wrap items-center gap-2"><StatusTag status={order.orderStatus} /> <span className="text-[#546C68]">{payment(order)}</span></p>
              <p className="mt-2 text-sm text-[#546C68]">{order.deliveryAddress}, {order.city}</p>
            </header>
            <OrderSteps status={order.orderStatus} pickup={order.paymentMethod === 'in_store_pickup'} />
            {order.items.map(item => (
              <div key={item.id} className="flex justify-between gap-4 border-b border-[#062B2A]/20 pb-3 text-sm">
                <p className="text-[#062B2A]">{item.title} × {item.quantity}</p>
                <p className="font-semibold text-[#0B7268]">₹{(item.unitPrice * item.quantity).toLocaleString('en-IN')}</p>
              </div>
            ))}
            <p className="text-lg font-bold text-[#062B2A]">Total <span className="text-[#0B7268]">₹{order.totalInr.toLocaleString('en-IN')}</span></p>
            {order.paymentMethod==='card'&&['pending','failed'].includes(order.paymentStatus)&&order.orderStatus!=='cancelled'&&<PayOrdersButton orderIds={[order.id]} onPaid={()=>window.location.reload()}/>}
            {problem && <Trouble>{problem}</Trouble>}
            {['placed', 'confirmed'].includes(order.orderStatus) && <button type="button" onClick={() => setAsking(true)} className="min-h-11 rounded-xl border border-[#F3B8B8] px-5 font-semibold text-[#B42318] hover:bg-[#FEF3F2]">Cancel order</button>}
            <ConfirmActionDialog open={asking} title="Cancel this order?" description={`The shop is told at once.${order.paymentStatus === 'paid' ? ' Needora is asked to return your payment.' : ''} This can’t be undone.`} confirmLabel="Cancel order" busy={busy} onConfirm={() => void cancel()} onCancel={() => setAsking(false)} />
            {order.orderStatus==='delivered'&&<ReviewForm orderId={order.id}/>}
            <section className="space-y-3">
              <h2 className="font-bold text-[#062B2A]">Status history</h2>
              {[...order.history].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map(entry => (
                <div key={entry.id} className="rounded-xl border border-[#062B2A]/20 bg-[#F5F8F6]/60 p-3.5 text-sm">
                  <p className="font-semibold capitalize text-[#0B7268]">{entry.newStatus.replaceAll('_', ' ')}</p>
                  <p className="text-[#062B2A]">{entry.note}</p>
                  <time className="text-xs text-[#546C68]">{new Date(entry.createdAt).toLocaleString()}</time>
                </div>
              ))}
            </section>
          </article>
        )}
    </AccountShell>
  );
}
