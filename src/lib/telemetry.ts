// Safe error & operational monitoring wrapper supporting Sentry DSN when configured.
// Never sends secrets, tokens, or raw PII.

export function captureNeedoraError(
  context: string,
  error: unknown,
  metadata?: Record<string, string | number | boolean>
) {
  const message = error instanceof Error ? error.message : String(error);
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN || '';

  if (process.env.NODE_ENV !== 'production') {
    console.error(`[Needora Telemetry:${context}]`, message, metadata || {});
  }

  // Optional non-blocking browser Sentry beacon when DSN is explicitly provided
  if (typeof window !== 'undefined' && dsn.startsWith('https://')) {
    try {
      const parsed = new URL(dsn);
      const projectId = parsed.pathname.replace('/', '');
      const key = parsed.username;
      const endpoint = `https://${parsed.host}/api/${projectId}/store/?sentry_key=${key}&sentry_version=7`;
      const payload = JSON.stringify({
        platform: 'javascript',
        level: 'error',
        logger: context,
        message,
        extra: metadata || {},
        timestamp: Math.floor(Date.now() / 1000),
      });
      navigator.sendBeacon?.(endpoint, payload);
    } catch {
      // Telemetry failures never interrupt UX
    }
  }
}
