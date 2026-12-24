// Exact Needora TR v3.5.0 Validation Rules, Geography Guards, Time Slots & Error Mappers

export const TR_REGEX = {
  MOBILE: /^[6-9]\d{9}$/,
  OTP: /^\d{6}$/,
  // Initials are part of many names here: "K. Ravi", "S.K. Rao", "Ravi Kumar P."
  FULL_NAME: /^\p{L}[\p{L}\p{M}]*(?:(?:\. ?|[ '\u2019-])\p{L}[\p{L}\p{M}]*)*\.?$/u,
  GSTIN: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
  PINCODE: /^[1-9][0-9]{5}$/,
} as const;

export const ALLOWED_STATES = ['Andhra Pradesh'] as const;
export type AllowedState = (typeof ALLOWED_STATES)[number];

export const TS_AP_CITIES: Record<AllowedState, string[]> = {
  'Andhra Pradesh': ['Nidamanuru', 'Vijayawada', 'Ramavarapadu', 'Benz Circle', 'Patamata', 'Labbipet', 'Poranki'],
};

export const TS_AP_BOUNDS = {
  minLat: 12.6,
  maxLat: 19.95,
  minLng: 76.7,
  maxLng: 84.85,
} as const;

export function isWithinTelanganaAndhraPradesh(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= TS_AP_BOUNDS.minLat &&
    lat <= TS_AP_BOUNDS.maxLat &&
    lng >= TS_AP_BOUNDS.minLng &&
    lng <= TS_AP_BOUNDS.maxLng
  );
}

export function validateMobile(input: string): string | null {
  const clean = input.trim();
  if (!clean) return 'Mobile number is required.';
  if (!TR_REGEX.MOBILE.test(clean)) {
    return 'Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.';
  }
  return null;
}

export function validateOtp(input: string): string | null {
  const clean = input.trim();
  if (!clean) return 'Please enter the 6-digit verification code.';
  if (clean.length < 6) return 'Verification code must be exactly 6 digits.';
  if (!TR_REGEX.OTP.test(clean)) return 'Invalid or expired verification code. Please check and re-enter.';
  return null;
}

export function validateFullName(input: string): string | null {
  const clean = input.trim();
  if (!clean) return 'Full name is required.';
  if (clean.length < 2 || clean.length > 60) {
    return 'Full name must be between 2 and 60 characters.';
  }
  if (!TR_REGEX.FULL_NAME.test(clean)) {
    return 'Use letters, spaces, apostrophes, or hyphens only.';
  }
  return null;
}

export function isValidPersonName(input: string, maxLength = 100): boolean {
  const clean = input.trim();
  return clean.length >= 2 && clean.length <= maxLength && TR_REGEX.FULL_NAME.test(clean);
}

/** Who to ask for on a booking or enquiry. It can be a shop, a family or an office, so "AC & Home Care" and "Flat 4B" are fine. */
export function isValidContactName(input: string): boolean {
  const clean = input.trim();
  return clean.length >= 2 && clean.length <= 100 && /\p{L}/u.test(clean) && !/[<>\p{Cc}]/u.test(clean);
}

export function validateGstin(input: string, required = false): string | null {
  const clean = input.trim().toUpperCase();
  if (!clean) return required ? 'Enter a valid 15-character GSTIN number.' : null;
  if (!TR_REGEX.GSTIN.test(clean)) return 'Enter a valid 15-character GSTIN number.';
  return null;
}

export function validatePincode(input: string): string | null {
  const clean = input.trim();
  if (!TR_REGEX.PINCODE.test(clean)) return 'Enter a valid 6-digit Indian postal code.';
  return null;
}

export const SERVICE_TIME_SLOTS = [
  { label: '08:00 AM - 10:00 AM', startHour: 8 },
  { label: '10:00 AM - 12:00 PM', startHour: 10 },
  { label: '12:00 PM - 02:00 PM', startHour: 12 },
  { label: '02:00 PM - 04:00 PM', startHour: 14 },
  { label: '04:00 PM - 06:00 PM', startHour: 16 },
  { label: '06:00 PM - 08:00 PM', startHour: 18 },
] as const;

/** Returns available 2-hour arrival windows respecting 60-minute same-day booking lead time */
export function getAvailableTimeSlots(selectedDateIso: string, now = new Date()) {
  const todayIso = now.toISOString().slice(0, 10);
  const isToday = selectedDateIso === todayIso;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  return SERVICE_TIME_SLOTS.map((slot) => {
    const slotStartMinutes = slot.startHour * 60;
    const disabled = isToday && slotStartMinutes <= currentMinutes + 60;
    return { ...slot, disabled };
  });
}

export function mapPostgresError(code?: string | null, fallback = 'Operation failed. Please try again.'): string {
  switch (code) {
    case '23505':
      return 'An account with this mobile number or email already exists.';
    case '23503':
      return 'Referenced profile or parent record does not exist.';
    case '23514':
      return 'Submitted information does not meet platform requirements.';
    case '42501':
      return 'Access denied: You do not have permission to perform this action.';
    default:
      return fallback;
  }
}

export const MANDATORY_INSPECTION_DISCLOSURE =
  'Additional service charges will include parts, consumables, and extra labour determined post-inspection at doorstep.';

export const ZERO_COMMISSION_NOTICE =
  '₹0 Platform Fee: Payments settle directly with the merchant at store or doorstep (UPI QR / Cash).';
