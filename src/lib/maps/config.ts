const PLACEHOLDER_PATTERNS = [
  /^your[_-]/i,
  /^replace[_-]/i,
  /^placeholder/i,
  /^changeme/i,
  /^demo[_-]key/i,
  /^test[_-]key/i,
  /^none$/i,
  /^null$/i,
  /^undefined$/i,
];

export const GMP_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

export function isValidGoogleMapsKey(value?: string | null): boolean {
  const trimmed = (value || '').trim();
  if (trimmed.length < 16) return false;
  return !PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(trimmed));
}

export function getServerGoogleMapsKey(): string {
  const candidates = [
    process.env.VITE_GOOGLE_MAPS_API_KEY,
    process.env.GOOGLE_MAPS_SERVER_KEY,
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
  ];
  for (const candidate of candidates) {
    if (isValidGoogleMapsKey(candidate)) {
      return candidate!.trim();
    }
  }
  return '';
}

export function getClientGoogleMapsKey(): string {
  const candidate = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  return isValidGoogleMapsKey(candidate) ? candidate!.trim() : '';
}

export function getGoogleMapsMapId(): string {
  const candidate = (process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || '').trim();
  if (candidate && !PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(candidate))) {
    return candidate;
  }
  return 'DEMO_MAP_ID';
}

export function isQuotaExceededPayload(status: number, body: any): boolean {
  if (status === 429) return true;
  const gStatus = String(body?.status || body?.error?.status || '').toUpperCase();
  const msg = String(body?.error_message || body?.error?.message || '').toLowerCase();
  return (
    gStatus === 'RESOURCE_EXHAUSTED' ||
    gStatus === 'OVER_QUERY_LIMIT' ||
    gStatus === 'OVER_DAILY_LIMIT' ||
    msg.includes('quota') ||
    msg.includes('rate limit')
  );
}
