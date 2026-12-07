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
import { useLanguage } from '@/context/LanguageContext';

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
  { href: '/profile/delete-account', label: '12. Delete Account', desc: 'Permanent 30-day soft-delete & data anonymization', icon: Trash2, destructive: true },
];

export default function CustomerProfilePage() {
  const { t } = useLanguage();
  const [session, setSession] = useState<TrCustomerSession | null>(null);
  const [dbProfile, setDbProfile] = useState<{
    full_name?: string | null;
    mobile_number?: string | null;
    state?: string | null;
  } | null>(null);

  useEffect(() => {
    setSession(getTrSession());
    fetch('/api/auth/profile', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.profile) setDbProfile(data.profile);
      })
      .catch(() => {});
  }, []);

  const displayName = dbProfile?.full_name || session?.fullName || t('profile.title');
  const displayMobile = dbProfile?.mobile_number || (session?.mobile ? `+91 ${session.mobile}` : 'Add mobile in Edit Profile');
  const displayState = dbProfile?.state || session?.state || 'Andhra Pradesh';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 space-y-6">
        {/* Profile Summary Card */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-900 text-2xl font-extrabold text-white">
              {(displayName || 'N').charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl md:text-2xl font-extrabold text-navy-900">
                  {displayName}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="h-3.5 w-3.5" /> OTP Verified
                </span>
              </div>
              <p className="mt-1 flex items-center gap-3 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1 font-medium">
                  <Smartphone className="h-4 w-4 text-brand-500" />
                  {displayMobile}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-4 w-4 text-navy-900" />
                  {displayState}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/profile/addresses"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-navy-900 hover:bg-slate-100"
            >
              <MapPin className="h-4 w-4 text-brand-500" />
              Saved TS/AP Addresses
            </Link>
            {!session && (
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-600"
              >
                Sign In via Mobile OTP
              </Link>
            )}
          </div>
        </section>

        {/* Exact 12-Item TR v3.5.0 Profile Navigation */}
        <section className="rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-sm">
          <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-navy-900">
              Account Settings &amp; Partner Workflows (12 Modules)
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {PROFILE_MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center justify-between px-6 py-4 hover:bg-slate-50 transition"
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        item.destructive
                          ? 'bg-red-50 text-red-600'
                          : 'bg-slate-100 text-navy-900'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p
                        className={`text-sm font-bold ${
                          item.destructive ? 'text-red-600' : 'text-navy-900'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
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
