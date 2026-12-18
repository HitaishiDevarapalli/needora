export interface NeedoraAutofillProfile {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  locality?: string;
  city?: string;
  pincode?: string;
  latitude?: number | null;
  longitude?: number | null;
}

const AUTOFILL_STORAGE_KEY = 'needora_user_autofill_v1';

export function getStoredAutofill(): NeedoraAutofillProfile {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(AUTOFILL_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as NeedoraAutofillProfile) : {};
  } catch {
    return {};
  }
}

export function saveAutofillDetails(patch: NeedoraAutofillProfile): NeedoraAutofillProfile {
  const current = getStoredAutofill();
  const next: NeedoraAutofillProfile = { ...current };

  const assignIfNonEmpty = (key: keyof NeedoraAutofillProfile, val: unknown) => {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed) (next as Record<string, unknown>)[key] = trimmed;
    } else if (typeof val === 'number' && Number.isFinite(val)) {
      (next as Record<string, unknown>)[key] = val;
    }
  };

  assignIfNonEmpty('name', patch.name);
  assignIfNonEmpty('phone', patch.phone);
  assignIfNonEmpty('email', patch.email);
  assignIfNonEmpty('address', patch.address);
  assignIfNonEmpty('locality', patch.locality);
  assignIfNonEmpty('city', patch.city);
  assignIfNonEmpty('pincode', patch.pincode);
  assignIfNonEmpty('latitude', patch.latitude);
  assignIfNonEmpty('longitude', patch.longitude);

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(AUTOFILL_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}
