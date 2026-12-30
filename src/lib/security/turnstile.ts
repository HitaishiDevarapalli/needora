import { createHmac, timingSafeEqual } from 'node:crypto';

export const CHECK_COOKIE = 'needora_human';
export const CHECK_SECONDS = 12 * 60 * 60;

const siteKey = () => (process.env.TURNSTILE_SITE_KEY || '').trim();
const secretKey = () => (process.env.TURNSTILE_SECRET_KEY || '').trim();

/** The check is off until both Cloudflare Turnstile keys are set, so a missing key never locks people out. */
export const checkEnabled = () => Boolean(siteKey() && secretKey());
export const checkSiteKey = () => (checkEnabled() ? siteKey() : '');

const sign = (expires: string) => createHmac('sha256', secretKey()).update(`needora-human:${expires}`).digest('base64url');

export function issuePass() {
  const expires = String(Date.now() + CHECK_SECONDS * 1000);
  return `${expires}.${sign(expires)}`;
}

export function hasPass(cookie: string | undefined): boolean {
  if (!checkEnabled()) return true;
  const [expires, signature] = (cookie || '').split('.');
  if (!expires || !signature || !(Number(expires) > Date.now())) return false;
  const expected = Buffer.from(sign(expires));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Cloudflare decides; the browser's word is never taken for it. */
export async function verifyToken(token: string): Promise<boolean> {
  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret: secretKey(), response: token }),
    signal: AbortSignal.timeout(8000),
    cache: 'no-store',
  });
  return Boolean((await response.json()).success);
}
