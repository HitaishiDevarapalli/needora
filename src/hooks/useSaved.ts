'use client';

import { useSyncExternalStore } from 'react';
import { getClientAuthSession } from '@/lib/auth/clientSessionCache';

export type SavedKind = 'product' | 'service' | 'retailer' | 'provider';

// One list for the whole page, so a grid of hearts asks the server once.
let saved = new Set<string>();
let asked = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

async function load() {
  if (!(await getClientAuthSession())?.session) return;
  const response = await fetch('/api/account/saved', { cache: 'no-store' });
  if (!response.ok) return;
  const data = await response.json();
  saved = new Set([...(data.savedProducts || []), ...(data.savedServices || []), ...(data.savedBusinesses || [])]);
  tell();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  if (!asked) {
    asked = true;
    void load().catch(() => { asked = false; });
  }
  return () => { listeners.delete(listener); };
};

/** Whether this is saved, and a function that saves or removes it. Signed-out visitors go to sign in first. */
export function useSaved(kind: SavedKind, id: string) {
  const on = useSyncExternalStore(subscribe, () => saved.has(id), () => false);
  const set = (value: boolean) => {
    saved = new Set(saved);
    if (value) saved.add(id); else saved.delete(id);
    tell();
  };
  const toggle = async () => {
    const value = !saved.has(id);
    set(value);
    const response = await fetch('/api/account/saved', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'save', entityType: kind, entityId: id, value }),
    }).catch(() => null);
    if (response?.ok) return true;
    set(!value);
    if (response?.status === 401) window.location.assign('/login?next=' + encodeURIComponent(window.location.pathname + window.location.search));
    return false;
  };
  return [on, toggle] as const;
}
