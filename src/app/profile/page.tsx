'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Bookmark,
  Heart,
  UserCog,
  ReceiptIndianRupee,
  Languages,
  Bell,
  FileText,
  Star,
  HelpCircle,
  Store,
  PowerOff,
  Trash2,
  MapPin,
  ChevronRight,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { getTrSession, type TrCustomerSession } from '@/lib/trClientStore';

const PROFILE_MENU_ITEMS = [
  { href: '/profile/saved', label: '1. Saved Items', desc: 'Saved products, services & short reels', icon: Bookmark },
  { href: '/profile/favourites', label: '2. Favourite Merchants', desc: 'Preferred Telangana & AP shops and technicians', icon: Heart },
  { href: '/profile/edit', label: '3. Edit Profile', desc: 'Update display name, avatar & operating state', icon: UserCog },
  { href: '/profile/transactions', label: '4. My Transactions (₹0 Fee)', desc: 'Product enquiries, service visits & POS receipts', icon: ReceiptIndianRupee },
  { href: '/profile/language', label: '5. Choose Language', desc: 'Switch English, తెలుగు or हिंदी', icon: Languages },
  { href: '/profile/notifications', label: '6. Notifications Center', desc: 'Dispatch notices, quotes & admin updates', icon: Bell },
  { href: '/profile/policy', label: '7. Policy & Guidelines', desc: 'Privacy, terms & ₹0 platform commission notice', icon: FileText },
  { href: '/profile/feedback', label: '8. Feedback & Reviews', desc: 'Rate your Needora experience (1–5 stars)', icon: Star },
  { href: '/profile/help', label: '9. Help & Support Tickets', desc: 'Raise & track customer support tickets', icon: HelpCircle },
  { href: '/profile/become-merchant', label: '10. Become a Merchant Partner', desc: 'Register Retail Store or Service Technician', icon: Store },
  { href: '/profile/deactivate-business', label: '11. Deactivate Business Profile', desc: 'Hide business listings without losing customer account', icon: PowerOff },
  { href: '/profile/delete-account', label: '12. Delete Account', desc: 'Close account and deactivate listings', icon: Trash2, destructive: true },
];

export default function CustomerProfilePage() {
  const [session, setSession] = useState<TrCustomerSession | null>(null);
  const [dbProfile, setDbProfile] = useState<{
    full_name?: string | null;
    mobile_number?: string | null;
    state?: string | null;
    email?: string | null;
  } | null>(null);

  useEffect(() => {
    const update = () => setSession(getTrSession());
    update();
    fetch('/api/auth/profile', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.profile) setDbProfile(data.profile);
      })
      .catch(() => {});
    window.addEventListener('needora_storage_update', update);
    return () => window.removeEventListener('needora_storage_update', update);
  }, []);

  const displayName = dbProfile?.full_name || session?.fullName || 'Needora Customer';
  const displayMobile = dbProfile?.mobile_number || (session?.mobile ? `+91 ${session.mobile}` : 'Phone not linked');
  const displayState = dbProfile?.state || session?.state || 'Andhra Pradesh';

  return (
    <div className="premium-site min-h-screen bg-[#faf9f5] text-[#182b2a] flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 space-y-6">
        {/* Profile Summary Card */}
        <section className="rounded-3xl border border-[#e5e7df] bg-white p-6 md:p-8 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#183f36] text-2xl font-bold text-white">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl md:text-2xl font-bold text-[#182b2a]">
                  {displayName}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e9efe1] px-2.5 py-0.5 text-xs font-bold text-[#496d3b] border border-[#d8e6c9]">
                  <ShieldCheck className="h-3.5 w-3.5" /> Account
                </span>
              </div>
              <p className="mt-1 flex items-center gap-3 text-sm text-[#687761]">
                <span className="inline-flex items-center gap-1 font-medium">
                  <Smartphone className="h-4 w-4 text-[#ed6c37]" />
                  {displayMobile}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4 text-[#183f36]" />
                  {displayState}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/profile/addresses"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5e7df] bg-[#f5f4ec] px-4 py-2.5 text-xs font-bold text-[#182b2a] hover:bg-[#edf0e8]"
            >
              <MapPin className="h-4 w-4 text-[#ed6c37]" />
              Saved TS/AP Addresses
            </Link>
            {!session && !dbProfile && (
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#183f36] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#285747]"
              >
                Sign In
              </Link>
            )}
          </div>
        </section>

        {/* Exact 12-Item TR v3.5.0 Profile Navigation */}
        <section className="rounded-3xl border border-[#e5e7df] bg-white overflow-hidden shadow-xs">
          <div className="border-b border-[#e5e7df] bg-[#f5f4ec] px-6 py-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#182b2a]">
              Account Settings &amp; Partner Workflows (12 Modules)
            </h2>
          </div>
          <div className="divide-y divide-[#eef0e8]">
            {PROFILE_MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center justify-between px-6 py-4 hover:bg-[#faf9f5] transition"
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        item.destructive
                          ? 'bg-[#f8e8e2] text-[#a24a35]'
                          : 'bg-[#edf0e8] text-[#183f36]'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p
                        className={`text-sm font-bold ${
                          item.destructive ? 'text-[#a24a35]' : 'text-[#182b2a]'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-xs text-[#687761]">{item.desc}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#899088]" />
                </Link>
              );
            })}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
