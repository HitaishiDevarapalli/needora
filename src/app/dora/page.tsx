'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * TR Section 6 Compliance: Dora AI operates strictly via the persistent sidebar drawer,
 * never as an isolated standalone page. Navigating here opens the drawer on Home cleanly.
 */
export default function DoraRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/?openDora=1');
  }, [router]);
  return null;
}
