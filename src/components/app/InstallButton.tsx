'use client';

import Link from 'next/link';
import { Check, Download } from 'lucide-react';
import { installApp, useInstallState } from './install';

const look = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 font-semibold';

/** Installs with one tap where the browser allows it, otherwise shows where the steps are. */
export default function InstallButton({ stepsHref = '/get-app#steps' }: { stepsHref?: string }) {
  const state = useInstallState();
  if (state === 'installed') return <p className={`${look} bg-[#E3F1EC] text-[#095A54]`}><Check className="h-5 w-5" /> The app is installed</p>;
  const button = `${look} bg-[#0B7268] text-white hover:bg-[#095A54]`;
  if (state === 'ready') return <button type="button" onClick={() => void installApp()} className={button}><Download className="h-5 w-5" /> Install the app</button>;
  return <Link href={stepsHref} className={button}><Download className="h-5 w-5" /> Install the app</Link>;
}
