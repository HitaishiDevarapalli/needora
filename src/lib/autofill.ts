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

// Page-lifetime copy only: names, phones and addresses are saved in Supabase, never in the browser.
let remembered: NeedoraAutofillProfile = {};

if (typeof window !== 'undefined') {
  window.addEventListener('needora_auth_update', () => {
    remembered = {};
  });
}

export function getStoredAutofill(): NeedoraAutofillProfile {
  return remembered;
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

  if (typeof window !== 'undefined') remembered = next;
  return next;
}
