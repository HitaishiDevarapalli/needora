'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  User,
  MapPin,
  Package,
  Truck,
  Calendar,
  Heart,
  Store,
  Film,
  Star,
  Bell,
  CreditCard,
  ShieldCheck,
  HelpCircle,
  ArrowUpRight,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const CUSTOMER_TABS = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'profile', label: 'My Profile & Personal Info', icon: User },
  { key: 'addresses', label: 'Saved Addresses', icon: MapPin, href: '/profile/addresses' },
  { key: 'orders', label: 'My Orders & Track Orders', icon: Package, href: '/orders' },
  { key: 'track', label: 'Live Order Tracker', icon: Truck, href: '/orders/ORD-ND-849201' },
  { key: 'bookings', label: 'My Service Bookings', icon: Calendar, href: '/appointments' },
  { key: 'wishlist', label: 'Wishlist', icon: Heart, href: '/wishlist' },
  { key: 'followed', label: 'Followed Shops', icon: Store, href: '/profile/favourites' },
  { key: 'reels', label: 'Liked Reels', icon: Film, href: '/videos' },
  { key: 'reviews', label: 'My Reviews', icon: Star, href: '/profile/feedback' },
  { key: 'notifications', label: 'Notifications', icon: Bell, href: '/profile/notifications' },
  { key: 'payments', label: 'Payment History', icon: CreditCard, href: '/profile/transactions' },
  { key: 'security', label: 'Account Security', icon: ShieldCheck, href: '/auth/reset-password' },
  { key: 'support', label: 'Help & Support', icon: HelpCircle, href: '/profile/help' },
] as const;

export default function CustomerDashboardPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'profile'>('overview');

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 grid gap-6 lg:grid-cols-4">
        {/* Sidebar */}
        <aside className="rounded-3xl border border-[#E8EAF0] bg-white p-4 h-fit shadow-sm space-y-1">
          <p className="px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-[#70778A]">
            Customer Dashboard
          </p>
          {CUSTOMER_TABS.map((t) => {
            const Icon = t.icon;
            if ('href' in t && t.href) {
              return (
                <Link
                  key={t.key}
                  href={t.href}
                  className="flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold text-[#151B35] hover:bg-[#F7F8FC] transition"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-[#FF681E]" />
                    {t.label}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#70778A]" />
                </Link>
              );
            }
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key as 'overview' | 'profile')}
                className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold transition ${
                  activeTab === t.key
                    ? 'bg-[#101A43] text-white'
                    : 'text-[#151B35] hover:bg-[#F7F8FC]'
                }`}
              >
                <Icon className={`h-4 w-4 ${activeTab === t.key ? 'text-[#FF681E]' : 'text-[#70778A]'}`} />
                {t.label}
              </button>
            );
          })}
        </aside>

        {/* Workspace Content */}
        <section className="lg:col-span-3 space-y-6">
          <div className="rounded-3xl bg-[#101A43] text-white p-7 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-[#FF681E]">
                VERIFIED NEEDORA MEMBER
              </span>
              <h1 className="mt-2 font-display text-2xl font-extrabold">
                Welcome Back to Your Customer Hub
              </h1>
              <p className="mt-1 text-xs text-slate-300">
                Manage orders, tracked deliveries, doorstep service appointments, followed local shops, and security.
              </p>
            </div>
            <Link
              href="/profile/become-merchant"
              className="rounded-xl bg-[#FF681E] hover:bg-[#F15A16] px-5 py-2.5 text-xs font-bold text-white"
            >
              Upgrade to Business Partner
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Active Orders', val: '1', href: '/orders' },
              { label: 'Scheduled Services', val: '1', href: '/appointments' },
              { label: 'Wishlist Items', val: '2', href: '/wishlist' },
              { label: 'Followed Shops', val: '4', href: '/profile/favourites' },
            ].map((stat) => (
              <Link
                key={stat.label}
                href={stat.href}
                className="rounded-2xl border border-[#E8EAF0] bg-white p-5 hover:border-[#FF681E] transition shadow-sm"
              >
                <p className="text-xs font-bold uppercase text-[#70778A]">{stat.label}</p>
                <p className="mt-2 font-display text-3xl font-extrabold text-[#101A43]">{stat.val}</p>
              </Link>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-[#E8EAF0] bg-white p-6 space-y-3">
              <h2 className="font-display text-base font-extrabold text-[#101A43]">Recent Local Order</h2>
              <p className="text-xs text-[#70778A]">ORD-ND-849201 · Daikin 1.5 Ton 5-Star Inverter Split AC</p>
              <p className="text-sm font-extrabold text-[#16865C]">Status: Store Confirmed (₹38,682 Paid via UPI)</p>
              <Link href="/orders/ORD-ND-849201" className="inline-block text-xs font-bold text-[#FF681E] hover:underline">
                View Tracking Details →
              </Link>
            </div>

            <div className="rounded-2xl border border-[#E8EAF0] bg-white p-6 space-y-3">
              <h2 className="font-display text-base font-extrabold text-[#101A43]">Upcoming Home Service</h2>
              <p className="text-xs text-[#70778A]">APT-94102 · Split AC Gas Refill (Tomorrow 10 AM – 12 PM)</p>
              <p className="text-sm font-extrabold text-[#101A43]">Sai CoolTech Services · Verified Pro</p>
              <Link href="/appointments" className="inline-block text-xs font-bold text-[#FF681E] hover:underline">
                Manage Appointment →
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
