'use client';

import React from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  FileEdit,
  ShieldCheck,
  X,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';

export function ApplicationStatusTimeline({
  status,
  reason,
}: {
  status: string;
  reason?: string | null;
}) {
  const normalized = (status || 'drafted').toLowerCase();
  const isAccepted = normalized === 'approved' || normalized === 'active' || normalized === 'accepted';
  const isRejected = normalized === 'rejected' || normalized === 'requires_reupload';
  const isPending = normalized === 'pending' || normalized === 'under_review' || normalized === 'submitted';

  const steps = [
    {
      id: 'drafted',
      label: 'Drafted',
      sub: 'Details & KYC prepared',
      done: true,
      current: !isPending && !isAccepted && !isRejected,
      icon: FileEdit,
    },
    {
      id: 'pending',
      label: 'Pending Review',
      sub: isRejected ? 'Needs KYC update' : 'Admin verification queued',
      done: isAccepted,
      current: isPending || isRejected,
      error: isRejected,
      icon: isRejected ? AlertCircle : Clock,
    },
    {
      id: 'accepted',
      label: 'Accepted',
      sub: 'Dashboard unlocked live',
      done: isAccepted,
      current: isAccepted,
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="rounded-2xl border border-[#584632]/15 bg-[#FAF3E3]/65 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#584632]">
          Application Tracking Stage
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide border ${
            isAccepted
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : isRejected
                ? 'bg-rose-50 text-rose-800 border-rose-200'
                : isPending
                  ? 'bg-amber-50 text-[#C8792C] border-[#C8792C]/40'
                  : 'bg-white text-[#584632] border-[#584632]/20'
          }`}
        >
          {isAccepted ? 'Accepted' : isRejected ? 'Action Required' : isPending ? 'Pending' : 'Drafted'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {steps.map((step, index) => {
          const Icon = step.icon;
          return (
            <div
              key={step.id}
              className={`rounded-xl border p-3 flex items-start gap-2.5 transition ${
                step.error
                  ? 'border-rose-300 bg-rose-50'
                  : step.done
                    ? 'border-emerald-200 bg-white'
                    : step.current
                      ? 'border-[#C8792C] bg-white shadow-xs'
                      : 'border-[#584632]/12 bg-white/60 opacity-75'
              }`}
            >
              <span
                className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  step.error
                    ? 'bg-rose-600 text-white'
                    : step.done
                      ? 'bg-emerald-600 text-white'
                      : step.current
                        ? 'bg-[#C8792C] text-white'
                        : 'bg-[#FAF3E3] text-[#6E5A47]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#2D2116]">
                  {index + 1}. {step.label}
                </div>
                <div className="text-[10px] text-[#6E5A47] leading-snug">{step.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {isRejected && reason && (
        <p className="text-[11px] font-semibold text-rose-800 bg-rose-50 border border-rose-200 rounded-xl p-2.5">
          Reviewer Note: {reason}
        </p>
      )}
    </div>
  );
}

export default function PartnerApplicationPopup({
  open,
  onClose,
  partnerKind,
  businessName,
  status,
  message,
}: {
  open: boolean;
  onClose: () => void;
  partnerKind: 'retailer' | 'service';
  businessName: string;
  status: string;
  message: string;
}) {
  if (!open) return null;

  const isAccepted = ['approved', 'active', 'accepted'].includes((status || '').toLowerCase());
  const dashboardHref = partnerKind === 'retailer' ? '/retailer' : '/service-partner';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="partner-submit-modal-title"
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl border border-[#584632]/20 bg-white p-6 sm:p-7 shadow-2xl space-y-5 text-[#2D2116]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700">
              <CheckCircle2 className="w-6 h-6" />
            </span>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#C8792C]">
                {partnerKind === 'retailer' ? 'Retailer KYC' : 'Service Partner KYC'}
              </span>
              <h2
                id="partner-submit-modal-title"
                className="font-serif text-xl font-bold text-[#2D2116]"
              >
                Submitted Successfully!
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="rounded-full p-2 text-[#6E5A47] hover:bg-[#FAF3E3] hover:text-[#584632] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#6E5A47] leading-relaxed">
          <strong className="text-[#584632]">{businessName || 'Your application'}</strong> has been submitted for verification.{' '}
          {message}
        </p>

        <ApplicationStatusTimeline status={status || 'pending'} />

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <Link
            href="/merchant/pending-kyc"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#584632] px-4 py-3 text-xs font-bold text-white hover:bg-[#C8792C] transition-colors"
          >
            <span>Track My Application</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href={isAccepted ? dashboardHref : '/profile/become-merchant'}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[#584632]/25 bg-[#FAF3E3]/70 px-4 py-3 text-xs font-bold text-[#584632] hover:bg-[#F4D9A0]/55 transition-colors"
          >
            <span>{isAccepted ? 'Open Dashboard' : 'Partner Hub'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
