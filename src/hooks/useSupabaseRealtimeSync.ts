'use client';

import { useEffect, useRef } from 'react';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

interface UseRealtimeSyncOptions {
  channelName: string;
  tables: string[];
  onSync: () => void;
  enabled?: boolean;
}

/**
 * Centralized Supabase Realtime listener hook with automatic debounce and
 * clean channel teardown on unmount across Customer, Retailer, Provider & Admin portals.
 */
export function useSupabaseRealtimeSync({
  channelName,
  tables,
  onSync,
  enabled = true,
}: UseRealtimeSyncOptions) {
  const onSyncRef = useRef(onSync);
  onSyncRef.current = onSync;

  useEffect(() => {
    if (!enabled) return;

    const handleLocalCrossTabSync = () => onSyncRef.current();
    const refreshWhenVisible = () => { if (document.visibilityState === 'visible') onSyncRef.current(); };
    // A backup only: changes normally arrive through the channel below.
    const poll = setInterval(refreshWhenVisible, 300000);
    window.addEventListener('storage',refreshWhenVisible);
    window.addEventListener('focus', refreshWhenVisible);
    window.addEventListener('needora_portal_sync', handleLocalCrossTabSync);

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return () => {
        clearInterval(poll);
        window.removeEventListener('storage',refreshWhenVisible);
        window.removeEventListener('focus', refreshWhenVisible);
        window.removeEventListener('needora_portal_sync', handleLocalCrossTabSync);
      };
    }

    let timer: ReturnType<typeof setTimeout> | null = null;
    const debouncedRefresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => onSyncRef.current(), 180);
    };

    let channel = supabase.channel(channelName);
    for (const tbl of tables) {
      channel = channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: tbl },
        debouncedRefresh
      );
    }

    channel.subscribe();

    return () => {
      if (timer) clearTimeout(timer);
      clearInterval(poll);
      window.removeEventListener('storage',refreshWhenVisible);
      window.removeEventListener('focus', refreshWhenVisible);
      window.removeEventListener('needora_portal_sync', handleLocalCrossTabSync);
      supabase.removeChannel(channel);
    };
  }, [channelName, enabled, tables.join(',')]);
}

export function broadcastPortalSync() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('needora_portal_sync'));
    localStorage.setItem('needora_catalog_changed',String(Date.now()));
  }
}
