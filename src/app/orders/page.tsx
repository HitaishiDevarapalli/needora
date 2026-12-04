'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Package, ArrowRight, CheckCircle2 } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

interface OrderSummary {
  orderNumber: string;
  createdAt: string;
  totalInr: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  items?: Array<{ title: string; quantity: number }>;
}

const SAMPLE_ORDERS: OrderSummary[] = [
  {
    orderNumber: 'ORD-ND-849201',
    createdAt: '2026-12-03T10:30:00.000Z',
    totalInr: 38682,
    paymentMethod: 'upi',
    paymentStatus: 'paid',
    orderStatus: 'confirmed',
    items: [{ title: 'Daikin 1.5 Ton 5-Star Inverter Split AC', quantity: 1 }],
  },
];

export default function OrdersHistoryPage() {
  const [orders, setOrders] = useState<OrderSummary[]>(SAMPLE_ORDERS);

  useEffect(() => {
    try {
      const local = JSON.parse(localStorage.getItem('needora_orders_v4') || '[]');
      if (Array.isArray(local) && local.length > 0) {
        setOrders([...local, ...SAMPLE_ORDERS]);
      }
    } catch {
      // ignore
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-extrabold text-[#101A43]">My Orders &amp; Tracking</h1>
            <p className="text-xs text-[#70778A]">Track active local deliveries, store pickups, and payment history.</p>
          </div>
          <Link
            href="/products"
            className="rounded-xl bg-[#FF681E] hover:bg-[#F15A16] px-4 py-2.5 text-xs font-bold text-white"
          >
            Continue Shopping
          </Link>
        </div>

        <div className="space-y-4">
          {orders.map((o) => (
            <div key={o.orderNumber} className="rounded-2xl border border-[#E8EAF0] bg-white p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
              <div>
                <div className="flex items-center gap-2">
                  <Package className="h-4 w-4 text-[#FF681E]" />
                  <span className="font-mono text-xs font-bold text-[#101A43]">{o.orderNumber}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#16865C]">
                    <CheckCircle2 className="h-3 w-3" /> {o.orderStatus}
                  </span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-[#151B35]">
                  {o.items?.[0]?.title || 'Local Store Order'}
                  {o.items && o.items.length > 1 ? ` + ${o.items.length - 1} more` : ''}
                </p>
                <p className="text-xs text-[#70778A]">
                  Payment: {o.paymentMethod.toUpperCase()} ({o.paymentStatus}) ·{' '}
                  {new Date(o.createdAt).toLocaleDateString('en-IN')}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-lg font-extrabold text-[#101A43]">
                  ₹{(o.totalInr || 0).toLocaleString('en-IN')}
                </span>
                <Link
                  href={`/orders/${o.orderNumber}`}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#101A43] px-4 py-2 text-xs font-bold text-white hover:bg-[#18275B]"
                >
                  Track <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
