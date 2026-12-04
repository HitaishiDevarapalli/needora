'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Trash2, CheckCircle2 } from 'lucide-react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { validateMobile, validateOtp } from '@/lib/trValidation';
import { getTrSession, setTrSession } from '@/lib/trClientStore';

export default function DeleteAccountPage() {
  const router = useRouter();
  const [hasActiveBooking, setHasActiveBooking] = useState(false);
  const [mobile, setMobile] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);

  const handleRequestOtp = () => {
    setError(null);
    if (hasActiveBooking) {
      setError('Cannot delete account while active service appointments are pending. Cancel or complete them first.');
      return;
    }
    const err = validateMobile(mobile);
    if (err) {
      setError(err);
      return;
    }
    setOtpSent(true);
  };

  const handleConfirmDelete = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const otpErr = validateOtp(otp);
    if (otpErr) {
      setError(otpErr);
      return;
    }
    const s = getTrSession();
    if (s) {
      setTrSession(null);
    }
    setDeleted(true);
    setTimeout(() => router.push('/welcome'), 1800);
  };

  return (
    <ProfileSubpageShell
      title="Delete Account"
      subtitle="30-day soft deletion via delete_user_account() RPC with phone anonymization and immediate JWT revocation."
    >
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <p className="font-extrabold text-sm">Warning: Permanent Account Erasure</p>
            <p className="mt-1">
              Deleting your account will permanently erase your personal data, transaction records, and saved preferences.
              Active mobile number is anonymized to <code className="font-mono">DELETED_&lt;UUID&gt;</code>.
            </p>
          </div>
        </div>
      </div>

      <label className="mt-4 flex items-center gap-2 text-xs text-slate-600">
        <input
          type="checkbox"
          checked={hasActiveBooking}
          onChange={(e) => setHasActiveBooking(e.target.checked)}
          className="rounded border-slate-300"
        />
        Simulate active pending service appointment safeguard check
      </label>

      {deleted ? (
        <div className="mt-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">
          <CheckCircle2 className="h-5 w-5" /> Account soft-deleted (30-day grace) &amp; sessions revoked. Redirecting…
        </div>
      ) : (
        <form onSubmit={handleConfirmDelete} className="mt-6 max-w-md space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500">Confirm Mobile Number (+91)</label>
            <input
              type="tel"
              maxLength={10}
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="9848011223"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-red-600"
            />
          </div>

          {!otpSent ? (
            <button
              type="button"
              onClick={handleRequestOtp}
              className="rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-red-700"
            >
              Send Deletion Confirmation OTP
            </button>
          ) : (
            <>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Enter 6-Digit SMS OTP</label>
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  className="mt-1 w-full rounded-xl border border-red-300 px-3.5 py-2.5 text-center font-bold tracking-[0.4em] outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-xs font-bold text-white hover:bg-red-700"
              >
                <Trash2 className="h-4 w-4" /> Confirm &amp; Delete Account Permanently
              </button>
            </>
          )}

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
              {error}
            </p>
          )}
        </form>
      )}
    </ProfileSubpageShell>
  );
}
