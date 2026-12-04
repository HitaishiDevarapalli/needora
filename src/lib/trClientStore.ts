'use client';

export interface TrCustomerSession {
  id: string;
  mobile: string;
  fullName: string;
  state: 'Telangana' | 'Andhra Pradesh';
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

const KEY = 'needora_tr_customer_session_v35';

export function getTrSession(): TrCustomerSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as TrCustomerSession) : null;
  } catch {
    return null;
  }
}

export function setTrSession(session: TrCustomerSession | null) {
  if (typeof window === 'undefined') return;
  if (!session) {
    localStorage.removeItem(KEY);
  } else {
    localStorage.setItem(KEY, JSON.stringify(session));
  }
  window.dispatchEvent(new Event('needora_storage_update'));
}

export function patchTrSession(patch: Partial<TrCustomerSession>): TrCustomerSession | null {
  const existing = getTrSession();
  if (!existing) return null;
  const updated = { ...existing, ...patch };
  setTrSession(updated);
  return updated;
}
