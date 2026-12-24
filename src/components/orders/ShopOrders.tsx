'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Loader2, Phone } from 'lucide-react';
import OrderSteps from '@/components/orders/OrderSteps';
import { ConfirmActionDialog } from '@/components/admin/AdminUiPrimitives';
import { orderActions } from '@/lib/partner-navigation';

interface ShopOrder {
  id: string;
  orderNumber: string;
  orderStatus: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  city?: string;
  totalAmount: number;
  paymentMethod?: string;
  paymentStatus?: string;
  createdAt: string;
  items: { id: string; productName: string; quantity: number }[];
}

const TABS = [
  { id: 'new', label: 'New', has: (status: string) => status === 'placed' },
  { id: 'progress', label: 'In progress', has: (status: string) => ['confirmed', 'packed', 'shipped', 'out_for_delivery'].includes(status) },
  { id: 'done', label: 'Finished', has: (status: string) => ['delivered', 'cancelled'].includes(status) },
];
const PAYMENT: Record<string, string> = { cod: 'Cash on delivery', in_store_pickup: 'Customer pays at the store', card: 'Paid online' };

/** The shop's orders. Each one offers only the steps it can take next, as the database allows. */
export default function ShopOrders({ orders, onChanged }: { orders: ShopOrder[]; onChanged: () => Promise<unknown> | void }) {
  const [tab, setTab] = useState<string | null>(null);
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState<{ id: string; text: string; signedOut?: boolean } | null>(null);
  const [stopping, setStopping] = useState<{ order: ShopOrder; status: string; label: string } | null>(null);
  /** The saved step, shown at once while the list reloads. */
  const [moved, setMoved] = useState<Record<string, string>>({});

  const list = useMemo(() => orders.map((order) => ({ ...order, orderStatus: moved[order.id] || order.orderStatus })), [orders, moved]);
  const counts = TABS.map((item) => list.filter((order) => item.has(order.orderStatus)).length);
  const active = tab || (counts[0] ? 'new' : counts[1] ? 'progress' : 'done');
  const shown = list.filter((order) => TABS.find((item) => item.id === active)!.has(order.orderStatus));

  const move = async (order: ShopOrder, status: string) => {
    if (busy) return;
    setBusy(order.id + status);
    setProblem(null);
    // The tab stays where it is, so the shop sees where the order went.
    setTab(active);
    try {
      const response = await fetch('/api/orders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: order.id, status }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        setProblem(
          response.status === 401
            ? { id: order.id, text: 'Your session has ended.', signedOut: true }
            : { id: order.id, text: body?.error || 'The order could not be updated. Please try again.' }
        );
        if (response.status === 409) await onChanged();
        return;
      }
      const saved: string = body?.order?.orderStatus || ({ accepted: 'confirmed', rejected: 'cancelled' } as Record<string, string>)[status] || status;
      setMoved((prev) => ({ ...prev, [order.id]: saved }));
      setTab(TABS.find((item) => item.has(saved))!.id);
      await onChanged();
      setMoved((prev) => {
        const next = { ...prev };
        delete next[order.id];
        return next;
      });
    } catch {
      setProblem({ id: order.id, text: 'We couldn’t reach Needora. Check your connection and try again.' });
    } finally {
      setBusy('');
      setStopping(null);
    }
  };

  if (!orders.length) {
    return (
      <div className="rounded-2xl border border-[#DAE5E1] bg-white px-6 py-14 text-center">
        <h2 className="text-lg font-bold text-[#0A3B39]">No orders yet</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm text-[#546C68]">When a customer orders from your shop, it appears here for you to accept.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-[#0A3B39]">Orders</h2>
      <div role="group" aria-label="Show orders" className="flex flex-wrap gap-1.5">
        {TABS.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={active === item.id}
            onClick={() => setTab(item.id)}
            className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition-colors ${
              active === item.id ? 'bg-[#0A3B39] text-white' : 'border border-[#BFD0CB] bg-white text-[#2C4643] hover:bg-[#E3F1EC]'
            }`}
          >
            {item.label} <span className="tabular-nums">{counts[index]}</span>
          </button>
        ))}
      </div>

      {!shown.length && (
        <p className="rounded-2xl border border-[#DAE5E1] bg-white px-6 py-10 text-center text-sm text-[#546C68]">
          {active === 'new' ? 'No new orders to accept.' : active === 'progress' ? 'Nothing is being prepared right now.' : 'No finished orders yet.'}
        </p>
      )}

      {shown.map((order) => {
        const actions = orderActions(order.orderStatus, order.paymentMethod);
        return (
          <article key={order.id} aria-label={`Order ${order.orderNumber}`} className="space-y-5 rounded-2xl border border-[#DAE5E1] bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
              <div className="min-w-0">
                <ul className="text-base font-bold text-[#0C2422]">
                  {order.items.map((item) => <li key={item.id}>{item.quantity} × {item.productName}</li>)}
                </ul>
                <p className="mt-1 text-sm text-[#546C68]">
                  {order.orderNumber}, {new Date(order.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-lg font-bold tabular-nums text-[#0C2422]">₹{Number(order.totalAmount).toLocaleString('en-IN')}</p>
                <p className="text-sm text-[#546C68]">{order.paymentMethod === 'card' && order.paymentStatus !== 'paid' ? 'Online payment not received' : PAYMENT[order.paymentMethod || ''] || ''}</p>
              </div>
            </div>

            <OrderSteps status={order.orderStatus} pickup={order.paymentMethod === 'in_store_pickup'} />

            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-xl bg-[#F5F8F6] px-4 py-3 text-sm">
              <p className="min-w-0 text-[#2C4643]"><span className="font-semibold">{order.customerName || 'Customer'}</span><br />{[order.deliveryAddress, order.city].filter(Boolean).join(', ')}</p>
              {order.customerPhone && (
                <a href={`tel:${order.customerPhone}`} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-[#0B7268] underline-offset-4 hover:underline">
                  <Phone className="h-4 w-4" /> {order.customerPhone}
                </a>
              )}
            </div>

            {problem?.id === order.id && (
              <p role="alert" className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm font-semibold text-[#991B1B]">
                {problem.text} {problem.signedOut && <Link href="/login?next=%2Fretailer%3Ftab%3Dorders" className="underline">Sign in again</Link>}
              </p>
            )}

            {actions.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {actions.map((action) => {
                  const stop = action.status === 'rejected' || action.status === 'cancelled';
                  return (
                    <button
                      key={action.status}
                      type="button"
                      disabled={Boolean(busy)}
                      onClick={() => (stop ? setStopping({ order, ...action }) : void move(order, action.status))}
                      className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-5 text-sm font-bold transition-colors disabled:opacity-60 ${
                        stop ? 'border border-[#F3B8B8] bg-white text-[#B42318] hover:bg-[#FEF3F2]' : 'bg-[#0B7268] text-white hover:bg-[#095A54]'
                      }`}
                    >
                      {busy === order.id + action.status && <Loader2 className="h-4 w-4 animate-spin" />}
                      {action.label}
                    </button>
                  );
                })}
              </div>
            )}
          </article>
        );
      })}

      <ConfirmActionDialog
        open={Boolean(stopping)}
        title={stopping?.label === 'Reject' ? 'Reject this order?' : 'Cancel this order?'}
        description={`${stopping?.order.customerName || 'The customer'} will see it as cancelled, and the items go back into your stock. This can’t be undone.`}
        confirmLabel={stopping?.label === 'Reject' ? 'Reject order' : 'Cancel order'}
        busy={Boolean(busy)}
        onConfirm={() => stopping && void move(stopping.order, stopping.status)}
        onCancel={() => setStopping(null)}
      />
    </div>
  );
}
