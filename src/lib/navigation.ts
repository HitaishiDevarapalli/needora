import type { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';

/**
 * Navigates back safely using browser history when inside the Needora app
 * (including client-side Next.js <Link> transitions), while avoiding auth loops
 * or backing out to external origins.
 */
export function navigateBackSafely(router: AppRouterInstance, fallbackHref = '/'): void {
  if (typeof window === 'undefined') {
    router.push(fallbackHref);
    return;
  }

  let externalReferrer = false;
  let refPath = '';
  try {
    if (document.referrer) {
      const refUrl = new URL(document.referrer);
      if (refUrl.origin !== window.location.origin) {
        externalReferrer = true;
      } else {
        refPath = refUrl.pathname;
      }
    }
  } catch {
    refPath = '';
  }

  const cameFromAuth =
    refPath === '/login' || refPath === '/signup' || refPath.startsWith('/auth/');

  if (!externalReferrer && !cameFromAuth && window.history.length > 1) {
    router.back();
  } else {
    router.push(fallbackHref);
  }
}
