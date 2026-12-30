'use client';

import { useCallback, useEffect, useState } from 'react';

/** One half's own record, and a way to save part of it. */
export function useExtras(kind: 'retailer' | 'provider') {
  const [profile, setProfile] = useState<Record<string, any> | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    void fetch('/api/partners/profile?kind=' + kind, { cache: 'no-store' }).then(async (response) => {
      const body = await response.json().catch(() => null);
      if (!live) return;
      if (response.ok) setProfile(body.profile); else setError(body?.error || 'We couldn’t load this. Please refresh the page.');
    }).catch(() => live && setError('We couldn’t load this. Please refresh the page.'));
    return () => { live = false; };
  }, [kind]);
  /** Null when saved, or the reason it was not. */
  const save = useCallback(async (patch: object): Promise<string | null> => {
    const response = await fetch('/api/partners/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...patch, kind }) }).catch(() => null);
    if (response?.ok) return null;
    return (await response?.json().catch(() => null))?.error || 'We couldn’t save this. Check your connection and try again.';
  }, [kind]);
  return { profile, error, save };
}
