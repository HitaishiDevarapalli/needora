export function safeReturnPath(value: string | null | undefined, fallback = '/') {
  if (
    !value ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    value === '/api' ||
    value.startsWith('/api/') ||
    /^\/(auth\/callback|login|signup)(?:[/?#]|$)/.test(value)
  ) {
    return fallback;
  }
  return value;
}
