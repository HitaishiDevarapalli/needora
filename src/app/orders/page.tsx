'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Package, MapPin, Loader2, XCircle } from 'lucide-react';
import { StatusBadge } from '@/components/admin/AdminUiPrimitives';

export default function MyOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/orders?scope=customer', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setOrders(Array.isArray(json.orders) ? json.orders : []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleCancelOrder = async (orderId: string) => {
    const res = await fetch('/api/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId,
        status: 'cancelled',
        note: 'Cancelled by customer',
      }),
    });
    const json = await res.json();
    setNotice(json.message || json.error);
    loadOrders();
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Header />
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-900 flex items-center gap-2">
              <Package className="w-6 h-6 text-brand-500" /> My Orders
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Real-time order tracking and cancellation synced with local retailers.
            </p>
          </div>
          <Link href="/products" className="text-xs font-semibold text-navy-900 hover:text-brand-600">
            Browse Products &rarr;
          </Link>
        </div>

        {notice && (
          <div className="p-3 rounded-xl bg-slate-900 text-white text-xs font-semibold">{notice}</div>
        )}

        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading your orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <div className="text-base font-bold text-navy-900">No orders placed yet</div>
            <Link
              href="/products"
              className="inline-block px-5 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-semibold"
            >
              Shop Nearby Products
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <div className="text-sm font-bold text-navy-900">
                      Order #{order.orderNumber} &bull; {order.business?.name || 'Local Retailer'}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-brand-500" />
                      <span>
                        {order.deliveryAddress}, {order.city}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={order.status} />
                    <span className="text-base font-bold text-navy-900">
                      ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 text-xs">
                  {(order.items || []).map((item: any) => (
                    <div key={item.id} className="py-2 flex items-center justify-between">
                      <span>
                        <strong>{item.productName}</strong>{' '}
                        {item.variantName ? `(${item.variantName})` : ''} &times; {item.quantity}
                      </span>
                      <span className="font-semibold text-navy-900">
                        ₹{(item.unitPrice * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>

                {['pending', 'accepted'].includes(order.status) && (
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => handleCancelOrder(order.id)}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Request Cancellation
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
