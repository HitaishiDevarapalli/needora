/** The ten digits of an Indian mobile number, however it was typed: "+91 98765 43210", "098765 43210". */
export function mobileDigits(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) return digits.slice(2, 12);
  if (digits.length > 10 && digits.startsWith('0')) return digits.slice(1, 11);
  return digits.slice(0, 10);
}
export const isMobile = (digits: string) => /^[6-9]\d{9}$/.test(digits) && !/^(\d)\1+$/.test(digits);
export const spacedMobile = (digits: string) => (digits.length > 5 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits);
