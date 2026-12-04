'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CheckCircle2, PackageCheck, ArrowLeft, MapPin } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function OrderTrackingDetailPage() {
  const params = useParams();
  const orderId = String(params.id || 'ORD-ND-100201');
  const [order, setOrder] = useState<{
    orderNumber: string;
    totalInr: number;
    paymentMethod: string;
    paymentStatus: string;
    orderStatus: string;
    trackingSteps?: Array<{ key: string; label: string; completed: boolean; time: string }>;
  }>({
    orderNumber: orderId,
    totalInr: 38682,
    paymentMethod: 'upi',
    paymentStatus: 'paid',
    orderStatus: 'confirmed',
    trackingSteps: [
      { key: 'placed', label: 'Order Placed', completed: true, time: 'Just now' },
      { key: 'confirmed', label: 'Verified Local Store Confirmed', completed: true, time: '1 min ago' },
      { key: 'packed', label: 'Packed at Store Counter', completed: false, time: 'Pending' },
      { key: 'delivered', label: 'Delivered / Picked Up', completed: false, time: 'Expected Today' },
    ],
  });

  useEffect(() => {
    try {
      const list = JSON.parse(localStorage.getItem('needora_orders_v4') || '[]');
      const found = list.find((o: { orderNumber: string }) => o.orderNumber === orderId);
      if (found) setOrder(found);
    } catch {
      // ignore
    }
  }, [orderId]);

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10">
        <Link href="/orders" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#70778A] hover:text-[#101A43] mb-4">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Order History
        </Link>

        <div className="rounded-3xl border border-[#E8EAF0] bg-white p-7 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EAF0] pb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-[#16865C]">
                <PackageCheck className="h-3.5 w-3.5" /> Order Confirmed
              </span>
              <h1 className="mt-2 font-display text-2xl font-extrabold text-[#101A43]">
                Order #{order.orderNumber}
              </h1>
              <p className="text-xs text-[#70778A] mt-0.5 uppercase">
                Payment: {order.paymentMethod} · Status: {order.paymentStatus}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#70778A]">Total Paid / Payable</p>
              <p className="text-2xl font-extrabold text-[#101A43]">
                ₹{(order.totalInr || 0).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-sm font-extrabold uppercase tracking-wider text-[#70778A]">
              Live Fulfilment Timeline
            </h2>
            <div className="grid gap-3 sm:grid-cols-4">
              {(order.trackingSteps || []).map((st) => (
                <div
                  key={st.key}
                  className={`rounded-2xl border p-4 ${
                    st.completed ? 'border-[#16865C] bg-emerald-50/40' : 'border-[#E8EAF0] bg-[#F7F8FC]'
                  }`}
                >
                  <CheckCircle2
                    className={`h-5 w-5 ${st.completed ? 'text-[#16865C]' : 'text-[#CBD2E3]'}`}
                  />
                  <p className="mt-2 text-xs font-extrabold text-[#101A43]">{st.label}</p>
                  <p className="text-[11px] text-[#70778A] mt-0.5">{st.time}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-2xl bg-[#F0EEFF] p-4 text-xs text-[#101A43] font-medium">
            <MapPin className="h-4 w-4 text-[#FF681E] shrink-0" />
            Store Dispatch Hub: Vijay Digitals — Benz Circle, Vijayawada
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
