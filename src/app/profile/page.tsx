'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import {
  User,
  Store,
  Wrench,
  Package,
  ShoppingCart,
  ArrowRight,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { StatusBadge } from '@/components/admin/AdminUiPrimitives';
import type { UnifiedUserSession } from '@/lib/rbac';

export default function CustomerProfilePage() {
  const [session, setSession] = useState<UnifiedUserSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        setSession(json.authenticated ? json.session : null);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Header />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading customer profile...
          </div>
        ) : !session ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
            <div className="text-base font-bold text-navy-900">Sign in to access your profile</div>
            <Link
              href="/login"
              className="inline-block px-5 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-semibold"
            >
              Sign In
            </Link>
          </div>
        ) : (
          <>
            {/* Customer Identity Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-navy-900 text-white text-xl font-bold flex items-center justify-center">
                  {session.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h1 className="font-display text-xl font-bold text-navy-900">{session.name}</h1>
                  <p className="text-xs text-slate-500">
                    {session.email} {session.phone ? `• ${session.phone}` : ''}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {session.roles.map((r) => (
                      <span
                        key={r}
                        className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold uppercase text-navy-800"
                      >
                        {r.replace('_', ' ')}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <Link
                  href="/orders"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-navy-900"
                >
                  <Package className="w-3.5 h-3.5 text-brand-500" /> My Orders
                </Link>
                <Link
                  href="/cart"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold"
                >
                  <ShoppingCart className="w-3.5 h-3.5" /> Cart
                </Link>
              </div>
            </div>

            {/* Two Clearly Separated Partner Workflows */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* 1. Retailer Partner Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-navy-900 text-sm">
                    <Store className="w-4 h-4 text-brand-500" />
                    <span>Retailer Partner Account</span>
                  </div>
                  <StatusBadge status={session.retailerStatus} />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Sell products locally with verified store KYC, Google Maps pin placement, and order management.
                </p>
                {session.retailerStatus === 'approved' ? (
                  <Link
                    href="/retailer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Switch to Retailer Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <Link
                    href="/partner/retailer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 hover:bg-brand-600 text-white text-xs font-semibold"
                  >
                    <span>
                      {session.retailerStatus === 'pending'
                        ? 'View Pending Application'
                        : 'Become a Retailer Partner'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>

              {/* 2. Service Partner Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-2xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-navy-900 text-sm">
                    <Wrench className="w-4 h-4 text-navy-700" />
                    <span>Service Partner Account</span>
                  </div>
                  <StatusBadge status={session.serviceStatus} />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Receive matched customer service requests, confirm service agreements, and publish service reels.
                </p>
                {session.serviceStatus === 'approved' ? (
                  <Link
                    href="/service-partner"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Switch to Service Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <Link
                    href="/partner/service"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 hover:bg-brand-600 text-white text-xs font-semibold"
                  >
                    <span>
                      {session.serviceStatus === 'pending'
                        ? 'View Pending Application'
                        : 'Become a Service Partner'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
