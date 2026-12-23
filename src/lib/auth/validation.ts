export type PasswordStrength = 'weak' | 'light' | 'medium' | 'strong';

export const PASSWORD_REQUIREMENTS = [
  { id: 'length', label: 'At least 8 characters' },
  { id: 'case', label: 'Uppercase and lowercase letters' },
  { id: 'number', label: 'At least one number' },
  { id: 'symbol', label: 'At least one symbol' },
] as const;

export function getPasswordRequirements(password: string): Record<(typeof PASSWORD_REQUIREMENTS)[number]['id'], boolean> {
  return {
    length: password.length >= 8,
    case: /[A-Z]/.test(password) && /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9\s]/.test(password),
  };
}

export function getPasswordStrength(password: string): PasswordStrength {
  const requirements = getPasswordRequirements(password);
  const passed = Object.values(requirements).filter(Boolean).length;

  if (passed === 4 && password.length >= 12) return 'strong';
  if (passed === 4 || (passed >= 3 && password.length >= 10)) return 'medium';
  if (passed >= 2 && password.length >= 8) return 'light';
  return 'weak';
}

export function isStrongPassword(password: string): boolean {
  return Object.values(getPasswordRequirements(password)).every(Boolean);
}

export function isRegistrationEmailAllowed(email: string): boolean {
  return !/[0-9]/.test(email);
}
