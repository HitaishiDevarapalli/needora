"use client";
import { useEffect, useState } from 'react';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { accountRequest } from '@/hooks/useAccountRecords';
export default function DeactivateBusinessPage() {
  const [profiles, setProfiles] = useState<Array<{ id: string; name: string; active: boolean }>>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const load = async () => {
    try { const data = await accountRequest('business', 'GET'); setProfiles(data.records); setError(''); }
    catch (error) { setError(error instanceof Error ? error.message : 'Unable to load business status.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  const change = async (active: boolean) => {
    setLoading(true);
    try { await accountRequest('business', 'POST', { active }); await load(); }
    catch (error) { setError(error instanceof Error ? error.message : 'Unable to update business status.'); }
    finally { setLoading(false); }
  };
  return <ProfileSubpageShell title="Business availability" subtitle="Choose whether your approved business listings appear in discovery." error={error} loading={loading}>
    {profiles.map(profile => <p className="mb-3" key={profile.id}>{profile.name} — {profile.active ? 'Active' : 'Inactive'}</p>)}
    {!profiles.length && !loading && <p>No business profile is linked to this account.</p>}
    {!!profiles.length && <div className="mt-5 flex gap-3"><button disabled={loading} className="rounded-xl bg-red-600 px-4 py-2 text-white" onClick={() => void change(false)}>Deactivate listings</button><button disabled={loading} className="rounded-xl bg-emerald-700 px-4 py-2 text-white" onClick={() => void change(true)}>Activate eligible listings</button></div>}
  </ProfileSubpageShell>;
}
