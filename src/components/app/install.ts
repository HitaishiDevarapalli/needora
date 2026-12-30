'use client';

import { useSyncExternalStore } from 'react';

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
type State = 'unknown' | 'ready' | 'installed';

let waiting: InstallEvent | null = null;
let state: State = 'unknown';
const listeners = new Set<() => void>();
const change = (next: State) => {
  state = next;
  listeners.forEach((notify) => notify());
};

// Chrome offers installing once, soon after the page opens, so listen as soon as this file loads.
if (typeof window !== 'undefined') {
  if (window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone) state = 'installed';
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    waiting = event as InstallEvent;
    change('ready');
  });
  window.addEventListener('appinstalled', () => change('installed'));
}

/** 'ready' when this browser can install with one tap, 'installed' inside the app. */
export function useInstallState() {
  return useSyncExternalStore((notify) => { listeners.add(notify); return () => listeners.delete(notify); }, () => state, () => 'unknown' as State);
}

export async function installApp() {
  if (!waiting) return;
  const event = waiting;
  waiting = null;
  await event.prompt();
  const { outcome } = await event.userChoice;
  if (state !== 'installed') change(outcome === 'accepted' ? 'installed' : 'unknown');
}
