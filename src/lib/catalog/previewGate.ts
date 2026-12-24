import 'server-only';
import { NextResponse } from 'next/server';

/**
 * The preview catalogue contains invented shops, so a live site must never fall
 * back to it. It is served in development only, or on a deployment that sets
 * NEEDORA_PREVIEW_CATALOG=1 on purpose (for example a design review build).
 */
export function previewCatalogAllowed() {
  return process.env.NODE_ENV !== 'production' || process.env.NEEDORA_PREVIEW_CATALOG === '1';
}

export function directoryUnavailable() {
  return NextResponse.json(
    { error: 'The directory is temporarily unavailable. Please try again shortly.', dbConnected: false },
    { status: 503, headers: { 'Cache-Control': 'no-store' } }
  );
}
