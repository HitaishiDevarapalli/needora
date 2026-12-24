'use client';

export interface TrCustomerSession {
  id: string;
  mobile: string;
  fullName: string;
  state: 'Andhra Pradesh';
  preferredLanguage: 'en' | 'te' | 'hi';
  isProfileCompleted: boolean;
  isActive: boolean;
  isDeleted: boolean;
  merchantRole: 'none' | 'retailer' | 'service_provider';
  merchantStatus: 'none' | 'pending' | 'approved' | 'rejected' | 'requires_reupload' | 'active';
  mfaEnabled: boolean;
  mfaVerified: boolean;
  mfaSecret?: string;
}

// Page-lifetime copy only. Supabase holds the profile.
let current: TrCustomerSession | null = null;

export function getTrSession(): TrCustomerSession | null {
  return current;
}

export function setTrSession(session: TrCustomerSession | null) {
  if (typeof window === 'undefined') return;
  current = session;
  window.dispatchEvent(new Event('needora_storage_update'));
}

export function patchTrSession(patch: Partial<TrCustomerSession>): TrCustomerSession | null {
  const existing = getTrSession();
  if (!existing) return null;
  const updated = { ...existing, ...patch };
  setTrSession(updated);
  return updated;
}
