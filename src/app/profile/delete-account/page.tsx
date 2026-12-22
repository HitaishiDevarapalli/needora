"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { accountRequest } from '@/hooks/useAccountRecords';
import { clearCachedAccount } from '@/lib/storage';
export default function DeleteAccountPage() {
  const router = useRouter();
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const remove = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true);
    try {
      await accountRequest('profile', 'DELETE', { confirmation });
      clearCachedAccount(); router.replace('/welcome');
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to delete account.'); }
    finally { setBusy(false); }
  };
  return <ProfileSubpageShell title="Delete account" subtitle="Close your Needora account." error={error}>
    <p className="mb-4 text-sm">This deactivates your account and business listings and removes your name, email, phone and avatar from your customer profile. Order and service records are retained. Complete or cancel active orders and appointments first.</p>
    <p className="mb-4 text-sm">You must have signed in within the last ten minutes. Type DELETE to confirm.</p>
    <form onSubmit={remove} className="space-y-4"><label className="block">Confirmation<input aria-label="Deletion confirmation" value={confirmation} onChange={event => setConfirmation(event.target.value)} className="mt-2 block rounded-xl border px-4 py-2" /></label>
      <button disabled={busy || confirmation !== 'DELETE'} className="rounded-xl bg-blue-600 px-5 py-3 text-white disabled:opacity-40">{busy ? 'Deleting…' : 'Delete account'}</button>
    </form>
  </ProfileSubpageShell>;
}
