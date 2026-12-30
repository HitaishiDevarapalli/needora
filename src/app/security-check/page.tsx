import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { checkSiteKey } from '@/lib/security/turnstile';
import SecurityCheck from './SecurityCheck';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Security check', robots: { index: false } };

/** Same-site pages only. Unlike the sign-in return path, /login and /signup are allowed here. */
const localPage = (path: unknown) =>
  typeof path === 'string' && /^\/(?![/\\]|api(\/|$)|security-check)[^\\]*$/.test(path) ? path : '/';

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const destination = localPage(next);
  const siteKey = checkSiteKey();
  if (!siteKey) redirect(destination);
  return <SecurityCheck siteKey={siteKey} destination={destination} />;
}
