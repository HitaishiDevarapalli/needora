'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Scale, Check, Star, MapPin, ShoppingCart } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const COMPARE_PRODUCTS = [
  {
    id: 'cmp-1',
    name: 'Daikin 1.5 Ton 5-Star Inverter Split AC (MTKM50U)',
    brand: 'Daikin',
    category: 'Home Appliances',
    rating: 4.8,
    warranty: '1 Yr Comprehensive + 10 Yr Compressor',
    energy: '5-Star ISEER 5.2',
    sellers: [
      { store: 'Vijay Digitals - Benz Circle', distance: '1.2 km', price: 39490, pickup: 'Same-Day Pickup' },
      { store: 'Sri Lakshmi Electronics - Warangal', distance: '3.1 km', price: 40200, pickup: 'Same-Day Delivery' },
    ],
  },
  {
    id: 'cmp-2',
    name: 'LG 1.5 Ton 5-Star Dual Inverter Split AC',
    brand: 'LG',
    category: 'Home Appliances',
    rating: 4.7,
    warranty: '1 Yr Comprehensive + 10 Yr Compressor',
    energy: '5-Star AI Dual Inverter',
    sellers: [
      { store: 'Vijay Digitals - Benz Circle', distance: '1.2 km', price: 38990, pickup: 'In-Stock Today' },
      { store: 'Metro Cool Hub - Hyderabad', distance: '2.4 km', price: 39850, pickup: 'Free Local Delivery' },
    ],
  },
  {
    id: 'cmp-3',
    name: 'Voltas 1.5 Ton 5-Star Adjustable Inverter AC',
    brand: 'Voltas',
    category: 'Home Appliances',
    rating: 4.5,
    warranty: '1 Yr Comprehensive + 5 Yr Compressor',
    energy: '5-Star Copper Condenser',
    sellers: [
      { store: 'Coastal Appliances - Vizag', distance: '1.9 km', price: 35490, pickup: 'Ready in 2 Hours' },
      { store: 'Vijay Digitals - Guntur', distance: '2.8 km', price: 36100, pickup: 'Store Pickup / Delivery' },
    ],
  },
];

export default function CompareProductsPage() {
  const [selectedIds, setSelectedIds] = useState<string[]>(['cmp-1', 'cmp-2', 'cmp-3']);

  const toggle = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]
    );
  };

  const activeProducts = COMPARE_PRODUCTS.filter((p) => selectedIds.includes(p.id));

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0EEFF] px-3 py-1 text-xs font-bold text-[#101A43]">
              <Scale className="h-3.5 w-3.5 text-[#FF681E]" /> Multi-Store Price &amp; Spec Comparison
            </span>
            <h1 className="mt-2 font-display text-2xl md:text-3xl font-extrabold text-[#101A43]">
              Compare Local Prices Side-by-Side
            </h1>
            <p className="text-xs text-[#70778A]">
              Compare warranties, energy ratings, verified merchant stock, and lowest local prices.
            </p>
          </div>
          <Link
            href="/products"
            className="rounded-xl border border-[#E8EAF0] bg-white px-4 py-2 text-xs font-bold text-[#101A43]"
          >
            Browse Full Catalog
          </Link>
        </div>

        <div className="flex flex-wrap gap-2">
          {COMPARE_PRODUCTS.map((p) => {
            const active = selectedIds.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => toggle(p.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'border-[#101A43] bg-[#101A43] text-white'
                    : 'border-[#E8EAF0] bg-white text-[#70778A]'
                }`}
              >
                {active && <Check className="h-3.5 w-3.5 text-[#FF681E]" />}
                {p.brand} · {p.name.slice(0, 26)}…
              </button>
            );
          })}
        </div>

        <div className="overflow-x-auto rounded-3xl border border-[#E8EAF0] bg-white shadow-sm">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#E8EAF0] bg-[#F7F8FC]">
                <th className="p-4 font-extrabold text-[#70778A] uppercase w-44">Specification</th>
                {activeProducts.map((p) => (
                  <th key={p.id} className="p-4 font-display text-sm font-extrabold text-[#101A43]">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8EAF0]">
              <tr>
                <td className="p-4 font-bold text-[#70778A]">Customer Rating</td>
                {activeProducts.map((p) => (
                  <td key={p.id} className="p-4 font-bold text-[#151B35]">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
                      <Star className="h-3.5 w-3.5 fill-current" /> {p.rating}
                    </span>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-[#70778A]">Efficiency</td>
                {activeProducts.map((p) => (
                  <td key={p.id} className="p-4 font-semibold text-[#151B35]">{p.energy}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-[#70778A]">Official Warranty</td>
                {activeProducts.map((p) => (
                  <td key={p.id} className="p-4 text-[#70778A]">{p.warranty}</td>
                ))}
              </tr>
              <tr>
                <td className="p-4 font-bold text-[#70778A] align-top">Verified Local Sellers</td>
                {activeProducts.map((p) => (
                  <td key={p.id} className="p-4 space-y-2.5 align-top">
                    {p.sellers.map((s) => (
                      <div key={s.store} className="rounded-xl border border-[#E8EAF0] bg-[#F7F8FC] p-3">
                        <p className="font-bold text-[#101A43]">{s.store}</p>
                        <p className="flex items-center gap-1 text-[11px] text-[#70778A] mt-0.5">
                          <MapPin className="h-3 w-3 text-[#FF681E]" /> {s.distance} · {s.pickup}
                        </p>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-sm font-extrabold text-[#16865C]">
                            ₹{s.price.toLocaleString('en-IN')}
                          </span>
                          <Link
                            href="/cart"
                            className="inline-flex items-center gap-1 rounded-lg bg-[#FF681E] hover:bg-[#F15A16] px-2.5 py-1 text-[11px] font-bold text-white"
                          >
                            <ShoppingCart className="h-3 w-3" /> Add
                          </Link>
                        </div>
                      </div>
                    ))}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </main>
      <Footer />
    </div>
  );
}
