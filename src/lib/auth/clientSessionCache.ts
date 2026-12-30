import { portalOf } from '@/lib/auth/portal';
import type { UnifiedUserSession } from '@/lib/rbac';

interface SessionResponse {
  authenticated: boolean;
  dbConnected?: boolean;
  session: UnifiedUserSession | null;
}

// Each portal has its own sign-in, so each keeps its own copy.
const portalHere = () => (typeof window === 'undefined' ? 'customer' : portalOf(window.location.pathname + window.location.search));
const snapKey = () => `needora_header_session_v2_${portalHere()}`;
const CACHE_TTL_MS = 30_000;

let memoryCache: SessionResponse | null = null;
let memoryCachedAt = 0;
let memoryPortal = 'customer';
/** Moving between portals without a page load must not carry the other account along. */
function forgetOtherPortal() {
  if (memoryPortal === portalHere()) return;
  memoryPortal = portalHere();
  memoryCache = null;
  memoryCachedAt = 0;
  inFlight = null;
}
let inFlight: Promise<SessionResponse> | null = null;

if (typeof window !== 'undefined') {
  window.addEventListener('needora_auth_update', () => {
    memoryCache = null;
    memoryCachedAt = 0;
  });
}

export function getSnapshotSession(): UnifiedUserSession | null {
  forgetOtherPortal();
  if (memoryCache?.authenticated && memoryCache.session) return memoryCache.session;
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(snapKey());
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
  forgetOtherPortal();
  const portal = portalHere();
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
      if (portal !== portalHere()) return data;
      memoryCache = data;
      memoryCachedAt = Date.now();
      if (typeof window !== 'undefined') {
        try {
          if (data.authenticated && data.session) {
            window.sessionStorage.setItem(snapKey(), JSON.stringify(data.session));
          } else {
            window.sessionStorage.removeItem(snapKey());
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
