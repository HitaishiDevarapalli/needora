'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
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
import DashboardBanner from '@/components/ui/DashboardBanner';
import { navigateBackSafely } from '@/lib/navigation';
import { getTrSession, type TrCustomerSession } from '@/lib/trClientStore';

const PROFILE_MENU_ITEMS = [
  { href: '/profile/saved', label: 'Saved Items', desc: 'Saved products, services & short reels', icon: Bookmark },
  { href: '/profile/favourites', label: 'Favourite Merchants', desc: 'Preferred Nidamanuru, Vijayawada & Ramavarapadu shops', icon: Heart },
  { href: '/profile/edit', label: 'Edit Profile', desc: 'Update display name, avatar & operating state', icon: UserCog },
  { href: '/profile/transactions', label: 'My Transactions (₹0 Fee)', desc: 'Product enquiries, service visits & POS receipts', icon: ReceiptIndianRupee },
  { href: '/profile/language', label: 'Choose Language', desc: 'Switch English, తెలుగు or हिंदी', icon: Languages },
  { href: '/profile/notifications', label: 'Notifications Center', desc: 'Dispatch notices, quotes & admin updates', icon: Bell },
  { href: '/profile/policy', label: 'Policy & Guidelines', desc: 'Privacy, terms & ₹0 platform commission notice', icon: FileText },
  { href: '/profile/feedback', label: 'Feedback & Reviews', desc: 'Rate your Needora experience (1–5 stars)', icon: Star },
  { href: '/profile/help', label: 'Help & Support Tickets', desc: 'Raise & track customer support tickets', icon: HelpCircle },
  { href: '/profile/become-merchant', label: 'Become a Merchant Partner', desc: 'Register Retail Store or Service Technician', icon: Store },
  { href: '/profile/deactivate-business', label: 'Deactivate Business Profile', desc: 'Hide business listings without losing customer account', icon: PowerOff },
  { href: '/profile/delete-account', label: 'Delete Account', desc: 'Close account and deactivate listings', icon: Trash2, destructive: true },
];

export default function CustomerProfilePage() {
  const router = useRouter();
  const [session, setSession] = useState<TrCustomerSession | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [hasRetailer, setHasRetailer] = useState(false);
  const [hasService, setHasService] = useState(false);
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
        if (sessData?.authenticated) {
          setAuthenticated(true);
          const s = sessData.session;
          if (s?.retailerStatus && s.retailerStatus !== 'none') setHasRetailer(true);
          if (s?.serviceStatus && s.serviceStatus !== 'none') setHasService(true);
        }
        if (profData?.profile) setDbProfile(profData.profile);
      })
      .catch(() => {})
      .finally(() => setAuthLoading(false));
    window.addEventListener('needora_storage_update', update);
    return () => window.removeEventListener('needora_storage_update', update);
  }, []);

  const displayName = dbProfile?.full_name || session?.fullName || 'Your profile';
  const displayMobile =
    dbProfile?.mobile_number || (session?.mobile ? `+91 ${session.mobile}` : '');
  const displayState = dbProfile?.state || session?.state || 'Andhra Pradesh';
  const bannerSubtitle = [displayMobile, displayState].filter(Boolean).join(' · ');

  return (
    <div className="premium-site min-h-screen flex flex-col bg-white text-[#062B2A]">
      <Header />
      <main className="nd-perspective mx-auto w-full max-w-5xl flex-1 px-4 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-bold">
          <button
            type="button"
            onClick={() => navigateBackSafely(router, '/')}
            className="inline-flex items-center gap-1.5 text-[#062B2A] hover:text-[#0B7268] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>
          <Link href="/" className="font-semibold text-[#546C68] hover:text-[#062B2A] transition-colors">
            Home
          </Link>
        </div>
        <DashboardBanner
          eyebrow="Your account"
          title={displayName}
          subtitle={bannerSubtitle}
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#062B2A] bg-white px-4 py-2 text-xs font-bold text-[#062B2A] hover:bg-[#062B2A] hover:text-white transition"
                >
                  Sign In
                </Link>
              )}
            </div>
          }
        />

        {/* Role-gated Partner Switcher (only shown if user has a Retailer or Service Partner account) */}
        {(hasRetailer || hasService) && (
          <section className="grid gap-3.5 sm:grid-cols-2">
            {hasRetailer && (
              <Link
                href="/retailer"
                className="nd-3d-card rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <span className="nd-3d-icon-orb h-10 w-10 rounded-xl flex items-center justify-center">
                    <Store className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#062B2A]">Retailer Portal</p>
                    <p className="text-[11px] text-[#546C68]">Manage store, POS &amp; maps</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[#062B2A]" />
              </Link>
            )}
            {hasService && (
              <Link
                href="/service-partner"
                className="nd-3d-card rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <span className="nd-3d-icon-orb h-10 w-10 rounded-xl flex items-center justify-center">
                    <Wrench className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-[#062B2A]">Service Partner Portal</p>
                    <p className="text-[11px] text-[#546C68]">Bookings, leads &amp; coverage</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[#062B2A]" />
              </Link>
            )}
          </section>
        )}

        {/* Profile navigation */}
        <section className="nd-3d-surface rounded-3xl overflow-hidden p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[rgba(6,43,42,0.16)] pb-3.5">
            <h2 className="text-lg font-semibold text-[#0C2422]">
              Account settings
            </h2>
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
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'nd-3d-icon-orb'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-bold truncate ${
                          item.destructive ? 'text-blue-700' : 'text-[#062B2A]'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-xs text-[#546C68] line-clamp-1">{item.desc}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[#062B2A]/75 shrink-0" />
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
