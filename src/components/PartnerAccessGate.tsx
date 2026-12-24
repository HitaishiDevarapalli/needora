'use client';

import Link from 'next/link';
import NeedoraLogo from '@/components/NeedoraLogo';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  FileCheck2,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Store,
  UserPlus,
  Wrench,
} from 'lucide-react';

interface PartnerAccessGateProps {
  kind: 'retailer' | 'service';
  mode?: 'auth' | 'pending';
  status?: string;
  partnerName?: string;
  message?: string | null;
  signingOut: boolean;
  onSignOut: () => void;
  onOpenKyc?: () => void;
  onRefresh?: () => void;
}

export default function PartnerAccessGate({
  kind,
  mode = 'auth',
  status = 'pending',
  partnerName,
  message,
  signingOut,
  onSignOut,
  onOpenKyc,
  onRefresh,
}: PartnerAccessGateProps) {
  const isRetailer = kind === 'retailer';
  const isPending = mode === 'pending';
  const normStatus = (status || 'pending').toLowerCase();
  const isRejected = normStatus === 'rejected' || normStatus === 'suspended';
  const Icon = isPending ? (isRejected ? ShieldAlert : Clock) : isRetailer ? Store : Wrench;
  const title = isRetailer ? 'Retailer Partner' : 'Service Partner';
  const loginHref = isRetailer ? '/login?next=/retailer' : '/login?next=/service-partner';
  const registerHref = isRetailer ? '/partner/retailer' : '/partner/service';

  const defaultMsg = isPending
    ? isRejected
      ? 'Your partner application needs attention before your dashboard can be unlocked. Review and update your KYC details below.'
      : 'Your application is awaiting admin verification. Dashboard access unlocks automatically once approved.'
    : isRetailer
      ? 'Sign in with your approved retailer account or register your store to access the dashboard.'
      : 'Sign in with your approved service partner account or register your profile to access the dashboard.';

  return (
    <div className="min-h-[100dvh] w-full bg-[#F5F8F6] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[440px] rounded-3xl bg-white border border-[#062B2A]/12 shadow-[0_24px_60px_-28px_rgba(6,43,42,0.28)] overflow-hidden">
        {/* Top accent strip */}
        <div
          className={`h-1.5 w-full ${
            isPending && isRejected
              ? 'bg-gradient-to-r from-blue-500 via-blue-500 to-blue-400'
              : 'bg-gradient-to-r from-[#062B2A] via-[#0B7268] to-[#E3F1EC]'
          }`}
        />

        <div className="p-6 sm:p-8 flex flex-col items-center text-center">
          {/* Logo */}
          <Link href="/" className="mb-6 inline-flex hover:opacity-90 transition">
            <NeedoraLogo variant="horizontal" size="md" />
          </Link>

          {/* Square icon emblem */}
          <div
            className={`w-14 h-14 rounded-2xl border flex items-center justify-center mb-4 shadow-sm ${
              isPending && isRejected
                ? 'bg-blue-50 border-blue-200 text-blue-600'
                : 'bg-[#F5F8F6] border-[#0B7268]/25 text-[#062B2A]'
            }`}
          >
            <Icon className="w-6 h-6" />
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2.5 ${
              isPending
                ? isRejected
                  ? 'bg-blue-50 text-blue-700'
                  : 'bg-blue-50 text-blue-800 border border-blue-200/70'
                : 'bg-[#F5F8F6] text-[#095A54]'
            }`}
          >
            <ShieldCheck className="w-3 h-3" />
            {isPending ? `Status: ${normStatus.replace(/_/g, ' ')}` : 'Partner Workspace'}
          </span>

          <h1 className="font-serif text-2xl font-semibold text-[#2C4643] tracking-tight">
            {isPending
              ? isRejected
                ? 'Verification Required'
                : 'Pending Admin Approval'
              : `${title} Dashboard`}
          </h1>

          {isPending && partnerName && (
            <p className="mt-1 text-xs font-semibold text-[#095A54]">{partnerName}</p>
          )}

          <p className="mt-2 text-sm leading-relaxed text-[#546C68] max-w-[340px]">
            {message || defaultMsg}
          </p>

          {/* Primary square 2-tile action grid */}
          {isPending ? (
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 mt-7">
              <button
                type="button"
                onClick={onOpenKyc}
                className="group flex flex-col items-center justify-center gap-2 rounded-2xl bg-[#062B2A] hover:bg-[#062B2A] text-white p-4 min-h-[112px] text-center shadow-[0_12px_24px_-12px_rgba(6,43,42,0.55)] transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <FileCheck2 className="w-4 h-4" />
                </span>
                <span className="text-xs font-bold leading-snug">
                  View / Update
                  <br />
                  KYC Details
                </span>
              </button>

              <button
                type="button"
                onClick={onRefresh}
                className="group flex flex-col items-center justify-center gap-2 rounded-2xl bg-[#F5F8F6] hover:bg-[#E3F1EC] text-[#062B2A] border border-[#0B7268]/35 p-4 min-h-[112px] text-center transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <span className="w-9 h-9 rounded-xl bg-[#062B2A]/10 flex items-center justify-center text-[#062B2A]">
                  <RefreshCw className="w-4 h-4 transition-transform group-hover:rotate-45" />
                </span>
                <span className="text-xs font-bold leading-snug">
                  Refresh
                  <br />
                  Approval Status
                </span>
              </button>
            </div>
          ) : (
            <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 mt-7">
              <Link
                href={loginHref}
                className="group flex flex-col items-center justify-center gap-2 rounded-2xl bg-[#062B2A] hover:bg-[#062B2A] text-white p-4 min-h-[112px] text-center shadow-[0_12px_24px_-12px_rgba(6,43,42,0.55)] transition-all hover:-translate-y-0.5"
              >
                <span className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </span>
                <span className="text-xs font-bold leading-snug">
                  Sign in to
                  <br />
                  Dashboard
                </span>
              </Link>

              <Link
                href={registerHref}
                className="group flex flex-col items-center justify-center gap-2 rounded-2xl bg-[#F5F8F6] hover:bg-[#E3F1EC] text-[#062B2A] border border-[#0B7268]/35 p-4 min-h-[112px] text-center transition-all hover:-translate-y-0.5"
              >
                <span className="w-9 h-9 rounded-xl bg-[#062B2A]/10 flex items-center justify-center text-[#062B2A]">
                  <UserPlus className="w-4 h-4" />
                </span>
                <span className="text-xs font-bold leading-snug">
                  New Partner
                  <br />
                  Register / KYC
                </span>
              </Link>
            </div>
          )}

          {!isPending && onRefresh && (
            <button type="button" onClick={onRefresh} className="mt-4 inline-flex min-h-11 items-center gap-2 px-3 text-sm font-semibold text-[#0B7268] hover:underline">
              <RefreshCw className="h-4 w-4" /> Try again
            </button>
          )}

          {/* Subtle footer actions */}
          <div className="w-full mt-6 pt-5 border-t border-[#062B2A]/10 flex items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#546C68] hover:text-[#062B2A] transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </Link>

            <button
              type="button"
              onClick={onSignOut}
              disabled={signingOut}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 disabled:opacity-60 cursor-pointer transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              {signingOut ? 'Signing out...' : 'Sign out'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
