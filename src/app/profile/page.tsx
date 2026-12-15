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
  Wrench,
  ShieldCheck,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import Dashboard3DBanner from '@/components/ui/Dashboard3DBanner';
import { getTrSession, type TrCustomerSession } from '@/lib/trClientStore';

const PROFILE_MENU_ITEMS = [
  { href: '/profile/saved', label: '1. Saved Items', desc: 'Saved products, services & short reels', icon: Bookmark },
  { href: '/profile/favourites', label: '2. Favourite Merchants', desc: 'Preferred Nidamanuru, Vijayawada & Ramavarapadu shops', icon: Heart },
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
  const [authLoading, setAuthLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [dbProfile, setDbProfile] = useState<{
    full_name?: string | null;
    mobile_number?: string | null;
    state?: string | null;
    email?: string | null;
  } | null>(null);

  useEffect(() => {
    const update = () => setSession(getTrSession());
    update();
    Promise.all([
      fetch('/api/auth/session', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
      fetch('/api/auth/profile', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([sessData, profData]) => {
        if (sessData?.authenticated) setAuthenticated(true);
        if (profData?.profile) setDbProfile(profData.profile);
      })
      .catch(() => {})
      .finally(() => setAuthLoading(false));
    window.addEventListener('needora_storage_update', update);
    return () => window.removeEventListener('needora_storage_update', update);
  }, []);

  const displayName = dbProfile?.full_name || session?.fullName || 'Needora Customer';
  const displayMobile =
    dbProfile?.mobile_number || (session?.mobile ? `+91 ${session.mobile}` : 'Phone not linked');
  const displayState = dbProfile?.state || session?.state || 'Andhra Pradesh';

  return (
    <div className="premium-site min-h-screen flex flex-col">
      <Header />
      <main className="nd-perspective mx-auto w-full max-w-5xl flex-1 px-4 py-8 space-y-6">
        <Dashboard3DBanner
          eyebrow="CUSTOMER PORTAL"
          title={displayName}
          subtitle={`${displayMobile} · ${displayState}`}
          badgeText="Needora Account"
          accent="emerald"
          icon={<span className="text-xl font-bold">{displayName.charAt(0).toUpperCase()}</span>}
          rightSlot={
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/profile/addresses"
                className="nd-3d-gold-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
              >
                <MapPin className="h-4 w-4" />
                Saved Addresses
              </Link>
              {!authLoading && !authenticated && !session && !dbProfile && (
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#c8f9dc]/35 bg-[#0e3627]/85 px-4 py-2 text-xs font-bold text-white hover:bg-[#154c37]"
                >
                  Sign In
                </Link>
              )}
            </div>
          }
        />

        {/* Quick 4-Portal Switcher */}
        <section className="grid gap-3 sm:grid-cols-3">
          <Link
            href="/retailer"
            className="nd-3d-card rounded-2xl p-4 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <span className="nd-3d-icon-orb h-10 w-10 rounded-xl flex items-center justify-center">
                <Store className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-white">Retailer Portal</p>
                <p className="text-[11px] text-[#a6d4bc]">Manage store, POS &amp; maps</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#78edb0]" />
          </Link>
          <Link
            href="/service-partner"
            className="nd-3d-card rounded-2xl p-4 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <span className="nd-3d-icon-orb h-10 w-10 rounded-xl flex items-center justify-center">
                <Wrench className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-white">Service Partner Portal</p>
                <p className="text-[11px] text-[#a6d4bc]">Bookings, leads &amp; coverage</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#78edb0]" />
          </Link>
          <Link
            href="/admin"
            className="nd-3d-card rounded-2xl p-4 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <span className="nd-3d-icon-orb h-10 w-10 rounded-xl flex items-center justify-center">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-bold text-white">Admin Console</p>
                <p className="text-[11px] text-[#a6d4bc]">Verification &amp; operations</p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#78edb0]" />
          </Link>
        </section>

        {/* Exact 12-Item Profile Navigation with Unified 3D Emerald Card Grid */}
        <section className="nd-3d-surface rounded-3xl overflow-hidden p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#c8f9dc]/18 pb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#78edb0]">
              Customer Account &amp; Partner Controls (12 Modules)
            </h2>
            <span className="text-[11px] font-semibold text-[#a6d4bc]">3D Emerald Workspace</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {PROFILE_MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="nd-3d-card flex items-center justify-between rounded-2xl px-4 py-3.5"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        item.destructive
                          ? 'bg-red-500/20 text-red-300 border border-red-400/35'
                          : 'nd-3d-icon-orb'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-bold truncate ${
                          item.destructive ? 'text-red-300' : 'text-white'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-xs text-[#a6d4bc] line-clamp-1">{item.desc}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#78edb0]/70 shrink-0" />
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
