'use client';

import Link from 'next/link';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';

interface PartnerAccessGateProps {
  kind: 'retailer' | 'service';
  mode?: 'auth' | 'pending';
  status?: string;
  partnerName?: string;
  message?: string | null;
  signingOut: boolean;
  onSignOut: () => void;
  onOpenKyc?: () => void;
  onRefresh?: () => void;
}

const button = 'flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 font-semibold';
const main = `${button} bg-[#0B7268] text-white hover:bg-[#095A54]`;
const second = `${button} border border-[#CFDDD8] bg-white text-[#0C2422] hover:border-[#0B7268]`;

/** What a shop or service provider sees when their dashboard isn't open to them yet. */
export default function PartnerAccessGate({ kind, mode = 'auth', status = 'pending', partnerName, message, signingOut, onSignOut, onOpenKyc, onRefresh }: PartnerAccessGateProps) {
  const shop = kind === 'retailer';
  const waiting = mode === 'pending';
  const refused = ['rejected', 'suspended'].includes((status || 'pending').toLowerCase());
  const title = !waiting ? (shop ? 'Shop dashboard' : 'Service dashboard') : refused ? 'Your application needs changes' : 'We’re checking your application';
  const text = message || (!waiting
    ? `Sign in with your ${shop ? 'shop' : 'service provider'} account, or register your business.`
    : refused ? 'Update your details and documents, then send them again.' : 'Your dashboard opens as soon as our team approves it.');

  return (
    <div className="flex min-h-dvh flex-col bg-white text-[#0C2422]">
      <header className="flex min-h-16 items-center justify-between border-b border-[#DAE5E1] px-4 sm:px-8">
        <Link href="/" aria-label="Needora home"><NeedoraLogo variant="horizontal" size="md" /></Link>
        <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-[#0B7268]"><ArrowLeft className="h-4 w-4" /> Home</Link>
      </header>
      <main className="mx-auto w-full max-w-md px-4 pb-16 pt-14 sm:pt-24">
        <h1 className="text-[28px] font-bold leading-tight tracking-tight">{title}</h1>
        {waiting && partnerName && <p className="mt-1 font-semibold">{partnerName}</p>}
        <p className="mt-2 text-[#546C68]">{text}</p>
        <div className="mt-7 space-y-3">
          {waiting ? (
            <>
              <button type="button" onClick={onOpenKyc} className={main}>{refused ? 'Update my details' : 'See my details'}</button>
              <button type="button" onClick={onRefresh} className={second}><RefreshCw className="h-4 w-4" /> Check again</button>
            </>
          ) : (
            <>
              <Link href={`/login?next=${shop ? '/retailer' : '/service-partner'}`} className={main}>Sign in</Link>
              <Link href={shop ? '/partner/retailer' : '/partner/service'} className={second}>Register your business</Link>
              {onRefresh && <button type="button" onClick={onRefresh} className={`${button} text-[#0B7268] hover:underline`}><RefreshCw className="h-4 w-4" /> Try again</button>}
            </>
          )}
        </div>
        <button type="button" onClick={onSignOut} disabled={signingOut} className="mt-6 min-h-11 font-semibold text-[#B42318] hover:underline disabled:opacity-60">{signingOut ? 'Signing out…' : 'Sign out'}</button>
      </main>
    </div>
  );
}
