'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Store, Wrench, ArrowRight, Clock, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { ApplicationStatusTimeline } from '@/components/PartnerApplicationPopup';

interface PartnerRecord {
  kind: 'retailer' | 'provider';
  name: string;
  status: string;
  reason?: string | null;
}

export default function PendingKycPage() {
  const [records, setRecords] = useState<PartnerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStatus = useCallback(() => {
    setLoading(true);
    Promise.all([
      fetch('/api/partners/profile?kind=retailer', { cache: 'no-store' }).then(async (r) => {
        const d = await r.json();
        return r.ok && d.profile
          ? ({
              kind: 'retailer',
              name: d.profile.business_name,
              status: d.profile.kyc_status || 'pending',
              reason: d.profile.kyc_rejection_reason,
            } as PartnerRecord)
          : null;
      }),
      fetch('/api/partners/profile?kind=provider', { cache: 'no-store' }).then(async (r) => {
        const d = await r.json();
        return r.ok && d.profile
          ? ({
              kind: 'provider',
              name: d.profile.provider_name,
              status: d.profile.approval_status || 'pending',
              reason: d.profile.review_notes,
            } as PartnerRecord)
          : null;
      }),
    ])
      .then((list) => setRecords(list.filter((item): item is PartnerRecord => Boolean(item))))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load application status.'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  return (
    <ProfileSubpageShell
      loading={loading}
      error={error}
      title="Partner Application & KYC Status"
      subtitle="Admin verifies your submitted KYC before unlocking your Retailer or Service Partner Dashboard."
    >
      <div className="space-y-4">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => loadStatus()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#584632]/20 bg-white px-3.5 py-2 text-xs font-bold text-[#584632] hover:bg-[#FAF3E3] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Live Status</span>
          </button>
        </div>
        {records.map((row) => {
          const isApproved = row.status === 'approved' || row.status === 'active';
          const isRejected = row.status === 'rejected' || row.status === 'requires_reupload';
          const editHref = row.kind === 'retailer' ? '/partner/retailer' : '/partner/service';
          const dashHref = row.kind === 'retailer' ? '/retailer' : '/service-partner';

          return (
            <div
              key={`${row.kind}-${row.name}`}
              className="rounded-2xl border border-[#e5e7df] bg-[#f5f4ec] p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#e5e7df] flex items-center justify-center text-[#584632] shrink-0">
                    {row.kind === 'retailer' ? <Store className="w-5 h-5" /> : <Wrench className="w-5 h-5" />}
                  </div>
                  <div>
                    <div className="font-bold text-[#182b2a] text-base">{row.name}</div>
                    <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold">
                      {isApproved ? (
                        <span className="text-[#496d3b] inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Accepted &amp; Active
                        </span>
                      ) : isRejected ? (
                        <span className="text-[#a24a35] inline-flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" /> {row.status} {row.reason ? `— ${row.reason}` : ''}
                        </span>
                      ) : (
                        <span className="text-[#ed6c37] inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> Pending Admin KYC Verification
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {isApproved ? (
                    <Link href={dashHref} className="premium-button">
                      <span>Open Dashboard</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  ) : (
                    <Link
                      href={editHref}
                      className="rounded-lg border border-[#dce1d2] bg-white px-4 py-2.5 text-xs font-bold text-[#584632] hover:bg-[#edf0e8]"
                    >
                      View / Update Application &amp; KYC
                    </Link>
                  )}
                </div>
              </div>
              <ApplicationStatusTimeline status={row.status} reason={row.reason} />
            </div>
          );
        })}

        {!loading && !records.length && !error && (
          <div className="rounded-2xl border border-[#e5e7df] bg-[#f5f4ec] p-6 text-center space-y-3">
            <p className="text-sm font-semibold text-[#182b2a]">No partner application submitted yet.</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/partner/retailer" className="premium-button">
                Apply as Retailer Partner
              </Link>
              <Link
                href="/partner/service"
                className="rounded-lg border border-[#dce1d2] bg-white px-4 py-3 text-xs font-bold text-[#584632] hover:bg-[#edf0e8]"
              >
                Apply as Service Provider
              </Link>
            </div>
          </div>
        )}
      </div>
    </ProfileSubpageShell>
  );
}
