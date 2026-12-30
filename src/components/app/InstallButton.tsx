'use client';

import Link from 'next/link';
import { Download } from 'lucide-react';
import { ANDROID_APPS } from '@/lib/apps';
import { installApp, useInstallState } from './install';

const look = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 font-semibold';

/** The Android apps to download, with the browser's own install for iPhones and computers. */
export default function InstallButton({ stepsHref = '/get-app#steps' }: { stepsHref?: string }) {
  const state = useInstallState();
  const other = 'inline-flex min-h-11 items-center px-1 font-semibold text-[#0B7268] hover:underline';
  return (
    <div className="flex flex-wrap items-center gap-3">
      <a href={ANDROID_APPS.customer.file} download={ANDROID_APPS.customer.name} className={`${look} bg-[#0B7268] text-white hover:bg-[#095A54]`}><Download className="h-5 w-5" aria-hidden="true" /> Download Android app</a>
      <a href={ANDROID_APPS.business.file} download={ANDROID_APPS.business.name} className={`${look} border border-[#CFDDD8] bg-white text-[#0C2422] hover:border-[#0B7268]`}><Download className="h-5 w-5" aria-hidden="true" /> Business app</a>
      {state === 'ready'
        ? <button type="button" onClick={() => void installApp()} className={other}>Install from this browser</button>
        : state !== 'installed' && <Link href={stepsHref} className={other}>iPhone or computer</Link>}
    </div>
  );
}
