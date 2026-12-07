'use client';

import { useCallback, useEffect, useState } from 'react';

export async function accountRequest(resource: string, method: string, body?: unknown) {
  const response = await fetch('/api/account/data?resource=' + encodeURIComponent(resource), {
    method, cache: 'no-store', headers: { 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Unable to update your account.');
  return data;
}

export function useAccountRecords<T>(resource: string) {
  const [records, setRecords] = useState<T[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const data = await accountRequest(resource, 'GET');
      setRecords(data.records);
      setError('');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to load account records.');
    } finally {
      setLoading(false);
    }
  }, [resource]);
  useEffect(() => { void reload(); }, [reload]);
  const mutate = async (method: string, body: unknown) => {
    setError('');
    try {
      await accountRequest(resource, method, body);
      await reload();
      return true;
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to save changes.');
      return false;
    }
  };
  return { records, error, loading, reload, mutate, clearError: () => setError('') };
}
