'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Heart, ShoppingCart, Trash2, ArrowRight } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const INITIAL_WISHLIST = [
  {
    id: 'wl-1',
    title: 'Daikin 1.5 Ton 5-Star Inverter Split AC',
    store: 'Vijay Digitals - Benz Circle',
    price: 39490,
    mrp: 48000,
    inStock: true,
  },
  {
    id: 'wl-2',
    title: 'V-Guard Digi 200 Smart Voltage Stabilizer',
    store: 'Vijay Digitals - Benz Circle',
    price: 3490,
    mrp: 4200,
    inStock: true,
  },
];

export default function WishlistPage() {
  const [items, setItems] = useState(INITIAL_WISHLIST);

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-extrabold text-[#101A43] flex items-center gap-2">
              <Heart className="h-6 w-6 text-[#FF681E] fill-current" /> My Wishlist ({items.length})
            </h1>
            <p className="text-xs text-[#70778A]">Saved local store products ready to move to Cart or Compare.</p>
          </div>
          <Link href="/compare" className="text-xs font-bold text-[#FF681E] hover:underline">
            Compare Items →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <div key={item.id} className="rounded-2xl border border-[#E8EAF0] bg-white p-5 flex flex-col justify-between shadow-sm">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#16865C]">
                    In Stock Locally
                  </span>
                  <button
                    type="button"
                    onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                    className="rounded-lg p-1.5 text-[#70778A] hover:bg-red-50 hover:text-red-600"
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <h2 className="mt-2 font-display text-base font-extrabold text-[#101A43]">{item.title}</h2>
                <p className="text-xs text-[#70778A]">{item.store}</p>
                <p className="mt-2 text-lg font-extrabold text-[#101A43]">
                  ₹{item.price.toLocaleString('en-IN')}{' '}
                  <span className="text-xs font-normal text-[#70778A] line-through">
                    ₹{item.mrp.toLocaleString('en-IN')}
                  </span>
                </p>
              </div>
              <div className="mt-4 flex gap-2">
                <Link
                  href="/checkout"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF681E] hover:bg-[#F15A16] px-4 py-2.5 text-xs font-bold text-white"
                >
                  <ShoppingCart className="h-3.5 w-3.5" /> Proceed to Checkout
                </Link>
                <Link
                  href="/cart"
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E8EAF0] px-3.5 py-2.5 text-xs font-bold text-[#101A43]"
                >
                  Cart <ArrowRight className="h-3.5 w-3.5" />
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
