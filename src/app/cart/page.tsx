'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  MessageCircle,
  MapPin,
  Minus,
  Plus,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  Store,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { ZERO_COMMISSION_NOTICE } from '@/lib/trValidation';

interface CartLine {
  id: string;
  productId: string;
  productName: string;
  brand: string;
  priceInr: number;
  mrpInr: number;
  quantity: number;
  retailerId: string;
  storeName: string;
  storeCity: string;
  storePhone: string;
  status: 'in_cart' | 'enquired' | 'purchased_in_store';
}

const INITIAL_CART: CartLine[] = [
  {
    id: 'ci-1',
    productId: 'prod-daikin-15t',
    productName: 'Daikin 1.5 Ton 5-Star Inverter Split AC (MTKM50U)',
    brand: 'Daikin',
    priceInr: 39490,
    mrpInr: 48000,
    quantity: 1,
    retailerId: 'ret-vijay-digitals',
    storeName: 'Vijay Digitals - Benz Circle',
    storeCity: 'Vijayawada, Andhra Pradesh',
    storePhone: '919848011223',
    status: 'in_cart',
  },
  {
    id: 'ci-2',
    productId: 'prod-stabilizer',
    productName: 'V-Guard Digi 200 Smart Voltage Stabilizer',
    brand: 'V-Guard',
    priceInr: 3490,
    mrpInr: 4200,
    quantity: 1,
    retailerId: 'ret-vijay-digitals',
    storeName: 'Vijay Digitals - Benz Circle',
    storeCity: 'Vijayawada, Andhra Pradesh',
    storePhone: '919848011223',
    status: 'in_cart',
  },
];

export default function LocalEnquiryCartPage() {
  const [items, setItems] = useState<CartLine[]>(INITIAL_CART);
  const [notesByStore, setNotesByStore] = useState<Record<string, string>>({});

  const updateQty = (id: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextQty = Math.max(1, Math.min(10, item.quantity + delta)); // Max 10 per TR Section 6.4
        return { ...item, quantity: nextQty };
      })
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  // Group items store-wise for Amazon-style collation -> single WhatsApp enquiry
  const storesMap = new Map<string, CartLine[]>();
  for (const line of items) {
    const existing = storesMap.get(line.retailerId) || [];
    existing.push(line);
    storesMap.set(line.retailerId, existing);
  }
  const storeGroups = Array.from(storesMap.entries());

  const handleStoreEnquiry = (retailerId: string, lines: CartLine[]) => {
    const store = lines[0];
    const summaryText = lines
      .map((l) => `• ${l.productName} (Qty: ${l.quantity}) — Listed ₹${l.priceInr.toLocaleString('en-IN')}`)
      .join('\n');
    const customerNote = notesByStore[retailerId]?.trim();
    const msg = `Hi ${store.storeName},\nI would like to enquire & reserve these items for in-store pickup via Needora:\n${summaryText}${
      customerNote ? `\nNotes: ${customerNote}` : ''
    }\nTotal Quoted Value: ₹${lines.reduce((s, x) => s + x.priceInr * x.quantity, 0).toLocaleString('en-IN')} (Direct in-store payment).`;

    setItems((prev) =>
      prev.map((x) => (x.retailerId === retailerId ? { ...x, status: 'enquired' } : x))
    );
    window.open(`https://wa.me/${store.storePhone}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  };

  const handleMarkPurchased = (retailerId: string) => {
    setItems((prev) =>
      prev.map((x) => (x.retailerId === retailerId ? { ...x, status: 'purchased_in_store' } : x))
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-extrabold text-navy-900">
            Local Store Enquiry &amp; Pickup Basket
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Collate up to 10 units per item by store and send a direct availability reservation enquiry.
          </p>
        </div>

        <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
          <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
          <div>
            <p className="font-extrabold">Strict Zero Consumer Payment Gateway Boundary</p>
            <p className="mt-0.5">{ZERO_COMMISSION_NOTICE} No cards, netbanking, or advance escrow is collected online.</p>
          </div>
        </div>

        {storeGroups.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="font-bold text-navy-900">Your local enquiry basket is empty.</p>
            <Link
              href="/products"
              className="mt-4 inline-block rounded-xl bg-brand-500 px-5 py-2.5 text-xs font-bold text-white"
            >
              Browse Products Across TS &amp; AP
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {storeGroups.map(([retailerId, lines]) => {
              const store = lines[0];
              const storeTotal = lines.reduce((sum, l) => sum + l.priceInr * l.quantity, 0);
              const groupStatus = lines[0].status;

              return (
                <section
                  key={retailerId}
                  className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-sm"
                >
                  <div className="border-b border-slate-200 bg-slate-50 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Store className="h-5 w-5 text-brand-500" />
                      <div>
                        <h2 className="font-extrabold text-navy-900">{store.storeName}</h2>
                        <p className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <MapPin className="h-3.5 w-3.5" /> {store.storeCity}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                      Estimated Counter Total: ₹{storeTotal.toLocaleString('en-IN')} · ₹0 Platform Fee
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {lines.map((item) => (
                      <div key={item.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div>
                          <p className="text-[11px] font-bold uppercase text-slate-500">{item.brand}</p>
                          <p className="font-bold text-navy-900">{item.productName}</p>
                          <p className="mt-1 text-sm font-extrabold text-navy-900">
                            ₹{item.priceInr.toLocaleString('en-IN')}{' '}
                            <span className="ml-1.5 text-xs font-normal text-slate-400 line-through">
                              ₹{item.mrpInr.toLocaleString('en-IN')}
                            </span>
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50">
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, -1)}
                              className="p-2 text-slate-700 hover:bg-slate-200 rounded-l-xl"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="px-3 text-xs font-bold text-navy-900">{item.quantity} / 10</span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, 1)}
                              className="p-2 text-slate-700 hover:bg-slate-200 rounded-r-xl"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            aria-label="Remove item"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-slate-200 bg-slate-50/70 px-6 py-4 space-y-3">
                    <input
                      type="text"
                      value={notesByStore[retailerId] || ''}
                      onChange={(e) =>
                        setNotesByStore((prev) => ({ ...prev, [retailerId]: e.target.value }))
                      }
                      placeholder="Optional enquiry notes for store owner (e.g., Pickup at 5 PM, request copper piping quote)…"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-navy-900"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs font-semibold text-slate-600">
                        Status:{' '}
                        <span className="font-bold uppercase text-navy-900">
                          {groupStatus.replaceAll('_', ' ')}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleStoreEnquiry(retailerId, lines)}
                          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <MessageCircle className="h-4 w-4" />
                          Enquire / Reserve for In-Store Pickup (WhatsApp)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMarkPurchased(retailerId)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-navy-900 bg-white px-4 py-2.5 text-xs font-bold text-navy-900 hover:bg-navy-900 hover:text-white transition"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Mark as Purchased In-Store
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
