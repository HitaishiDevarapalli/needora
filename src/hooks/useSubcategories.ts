'use client';

import { useCallback, useEffect, useState } from 'react';
import type { SavedSubcategories } from '@/lib/catalog/subcategories';

/** What the admin changed about subcategories. Without an answer the built-in lists are used. */
export function useSubcategories() {
  const [saved, setSaved] = useState<SavedSubcategories>({});
  const reload = useCallback(async () => {
    const response = await fetch('/api/subcategories', { cache: 'no-store' }).catch(() => null);
    const body = response?.ok ? await response.json().catch(() => null) : null;
    if (body?.saved) setSaved(body.saved);
  }, []);
  useEffect(() => { void reload(); }, [reload]);
  return { saved, reload };
}
