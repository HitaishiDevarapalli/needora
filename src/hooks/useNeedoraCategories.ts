'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSupabaseRealtimeSync } from '@/hooks/useSupabaseRealtimeSync';
import type { LiveCategoryRow } from '@/lib/catalog/types';

export function useNeedoraCategories() {
  const [categories, setCategories] = useState<LiveCategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/categories', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to load categories.');
      setCategories(Array.isArray(data.categories) ? data.categories : []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useSupabaseRealtimeSync({
    channelName: 'needora-categories-sync',
    tables: ['categories', 'subcategories'],
    onSync: load,
  });

  const shopCategories = categories.filter((c) => c.categoryType === 'shop');
  const serviceCategories = categories.filter((c) => c.categoryType === 'service');
  const productCategories = categories.filter((c) => c.categoryType === 'product' || c.categoryType === 'shop');

  return {
    categories,
    shopCategories,
    serviceCategories,
    productCategories,
    loading,
    error,
    reload: load,
  };
}
