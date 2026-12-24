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
    <div className="rounded-2xl border border-[#062B2A]/15 bg-[#F5F8F6]/65 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#062B2A]">
          Application Tracking Stage
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide border ${
            isAccepted
              ? 'bg-blue-50 text-blue-800 border-blue-200'
              : isRejected
                ? 'bg-blue-50 text-blue-800 border-blue-200'
                : isPending
                  ? 'bg-blue-50 text-[#0B7268] border-[#0B7268]/40'
                  : 'bg-white text-[#062B2A] border-[#062B2A]/20'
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
                  ? 'border-blue-300 bg-blue-50'
                  : step.done
                    ? 'border-blue-200 bg-white'
                    : step.current
                      ? 'border-[#0B7268] bg-white shadow-xs'
                      : 'border-[#062B2A]/12 bg-white/60 opacity-75'
              }`}
            >
              <span
                className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  step.error
                    ? 'bg-blue-600 text-white'
                    : step.done
                      ? 'bg-blue-600 text-white'
                      : step.current
                        ? 'bg-[#0B7268] text-white'
                        : 'bg-[#F5F8F6] text-[#546C68]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#2C4643]">
                  {index + 1}. {step.label}
                </div>
                <div className="text-[10px] text-[#546C68] leading-snug">{step.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {isRejected && reason && (
        <p className="text-[11px] font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-xl p-2.5">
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
        className="w-full max-w-lg rounded-3xl border border-[#062B2A]/20 bg-white p-6 sm:p-7 shadow-2xl space-y-5 text-[#2C4643]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 border border-blue-200 text-blue-700">
              <CheckCircle2 className="w-6 h-6" />
            </span>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0B7268]">
                {partnerKind === 'retailer' ? 'Retailer KYC' : 'Service Partner KYC'}
              </span>
              <h2
                id="partner-submit-modal-title"
                className="font-serif text-xl font-bold text-[#2C4643]"
              >
                Submitted Successfully!
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close popup"
            className="rounded-full p-2 text-[#546C68] hover:bg-[#F5F8F6] hover:text-[#062B2A] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#546C68] leading-relaxed">
          <strong className="text-[#062B2A]">{businessName || 'Your application'}</strong> has been submitted for verification.{' '}
          {message}
        </p>

        <ApplicationStatusTimeline status={status || 'pending'} />

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <Link
            href="/merchant/pending-kyc"
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#062B2A] px-4 py-3 text-xs font-bold text-white hover:bg-[#0B7268] transition-colors"
          >
            <span>Track My Application</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href={dashboardHref}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[#062B2A]/25 bg-[#F5F8F6]/70 px-4 py-3 text-xs font-bold text-[#062B2A] hover:bg-[#E3F1EC]/55 transition-colors"
          >
            <span>{isAccepted ? 'Open Dashboard' : 'View Approval Status'}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
