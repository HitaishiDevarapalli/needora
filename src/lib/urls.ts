/**
 * Page addresses people see and share.
 * Listings made before 20261230020000_clean_slugs.sql carry their whole 32-letter id in the slug;
 * those show only its first 6 letters, and loadPublicListing finds them again.
 */
export const cleanSlug = (value?: string | null) => String(value || '').replace(/-([0-9a-f]{6})[0-9a-f]{26}$/, '-$1');

/** A slug that ends in an id, or in the start of one, as the lowest and highest id it can mean. */
export function idRange(slug: string): [string, string] | null {
  const tail = /-([0-9a-f]{32}|[0-9a-f]{6})$/.exec(slug)?.[1];
  if (!tail) return null;
  const uuid = (fill: string) => tail.padEnd(32, fill).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
  return [uuid('0'), uuid('f')];
}

const words = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).replace(/-$/, '');

/** /reels/fresh-biryani-9e745f65 */
// Needora's own clips have short ids that differ only at the end, so those are never cut.
const reelCode = (id: string) => (id.includes('-') ? id.slice(0, 8) : id);
export const reelPath = (reel: { id: string; title?: string | null }) => `/reels/${[words(reel.title || ''), reelCode(reel.id)].filter(Boolean).join('-')}`;

/** Finds the reel an address or an older link names. */
export const reelFromPath = <T extends { id: string; title?: string | null }>(reels: T[], value: string) =>
  reels.find((reel) => reel.id === value)
  || reels.find((reel) => value.split('-').pop() === reelCode(reel.id))
  // Links to Needora's clips shared before their code was complete.
  || (/-needora[01]$/.test(value) ? reels.find((reel) => words(reel.title || '') === value.replace(/-needora[01]$/, '')) : undefined);

/** The sign-in page, coming back to this page afterwards. */
export const signInPath = (next: string) => (next === '/' ? '/login' : `/login?next=${encodeURIComponent(next).replace(/%2F/g, '/')}`);
