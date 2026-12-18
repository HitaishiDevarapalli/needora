import type { UnifiedUserSession } from '@/lib/rbac';

interface SessionResponse {
  authenticated: boolean;
  dbConnected?: boolean;
  session: UnifiedUserSession | null;
}

const SESSION_SNAP_KEY = 'needora_header_session_v1';
const CACHE_TTL_MS = 30_000;

let memoryCache: SessionResponse | null = null;
let memoryCachedAt = 0;
let inFlight: Promise<SessionResponse> | null = null;

if (typeof window !== 'undefined') {
  window.addEventListener('needora_auth_update', () => {
    memoryCache = null;
    memoryCachedAt = 0;
  });
}

export function getSnapshotSession(): UnifiedUserSession | null {
  if (memoryCache?.authenticated && memoryCache.session) return memoryCache.session;
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_SNAP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UnifiedUserSession;
    return parsed?.userId ? parsed : null;
  } catch {
    return null;
  }
}

export function invalidateClientSessionCache() {
  memoryCache = null;
  memoryCachedAt = 0;
}

export async function getClientAuthSession(force = false): Promise<SessionResponse> {
  if (!force && memoryCache && Date.now() - memoryCachedAt < CACHE_TTL_MS) {
    return memoryCache;
  }
  if (!force && inFlight) {
    return inFlight;
  }

  inFlight = fetch('/api/auth/session', { cache: 'no-store' })
    .then(async (res) => {
      if (!res.ok) {
        return memoryCache || { authenticated: false, session: null };
      }
      const data = (await res.json()) as SessionResponse;
      memoryCache = data;
      memoryCachedAt = Date.now();
      if (typeof window !== 'undefined') {
        try {
          if (data.authenticated && data.session) {
            window.sessionStorage.setItem(SESSION_SNAP_KEY, JSON.stringify(data.session));
          } else {
            window.sessionStorage.removeItem(SESSION_SNAP_KEY);
          }
        } catch {
          // Ignore storage quota errors
        }
      }
      return data;
    })
    .catch(() => memoryCache || { authenticated: false, session: null })
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}
