'use client';

import { useRef, type ComponentType, type ReactNode } from 'react';
import Link from 'next/link';
import { ExternalLink, LogOut, Menu, User, X } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import TabBar from './TabBar';

export interface PartnerSection<T extends string> {
  id: T;
  label: string;
  /** A one-word name for the phone's bottom tabs. The first four sections that have one appear there. */
  short?: string;
  icon: ComponentType<{ className?: string }>;
  count?: number;
}

interface Props<T extends string> {
  kind: string;
  name: string;
  sections: PartnerSection<T>[];
  current: T;
  onChoose: (id: T) => void;
  signingOut: boolean;
  onSignOut: () => void;
  toast?: string | null;
  /** Changes to another business. Given the side it opens from. */
  switcher?: (align: 'left' | 'right') => ReactNode;
  children: ReactNode;
}

/** The frame around the business dashboard: a side menu on computers, bottom tabs on phones. */
export default function PartnerShell<T extends string>({ kind, name, sections, current, onChoose, signingOut, onSignOut, toast, switcher, children }: Props<T>) {
  const menu = useRef<HTMLDialogElement>(null);
  const choose = (id: T) => {
    menu.current?.close();
    onChoose(id);
    window.scrollTo(0, 0);
  };
  const tabs = sections.filter((section) => section.short).slice(0, 4);
  const row = 'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-[15px] font-semibold transition-colors';

  const list = (
    <>
      <nav aria-label={`${kind} dashboard`} className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-3">
        {sections.map(({ id, label, icon: Icon, count }) => (
          <button key={id} type="button" onClick={() => choose(id)} aria-current={current === id ? 'page' : undefined}
            className={`${row} ${current === id ? 'bg-[#E3F1EC] text-[#095A54]' : 'text-[#2C4643] hover:bg-[#F5F8F6]'}`}>
            <Icon className="h-5 w-5 shrink-0" />
            <span className="flex-1">{label}</span>
            {!!count && <span className="rounded-full bg-[#0B7268] px-2 py-0.5 text-xs font-bold tabular-nums text-white">{count}</span>}
          </button>
        ))}
      </nav>
      <div className="space-y-0.5 border-t border-[#DAE5E1] p-3 text-[#2C4643]">
        <Link href="/" className={`${row} hover:bg-[#F5F8F6]`}><ExternalLink className="h-5 w-5" /> View Needora</Link>
        <Link href="/profile" className={`${row} hover:bg-[#F5F8F6]`}><User className="h-5 w-5" /> My customer account</Link>
        <button type="button" onClick={onSignOut} disabled={signingOut} className={`${row} text-[#B42318] hover:bg-[#FEF3F2] disabled:opacity-60`}>
          <LogOut className="h-5 w-5" /> {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </>
  );

  return (
    <div className="premium-site min-h-dvh bg-white text-[#0C2422] lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      {toast && <div role="status" className="app-toast">{toast}</div>}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-[#DAE5E1] lg:flex">
        <div className="px-6 pb-3 pt-6">
          <Link href="/" className="inline-block"><NeedoraLogo variant="horizontal" size="sm" /></Link>
          <p className="mt-1 text-sm text-[#546C68]">{kind} dashboard</p>
          {switcher && <div className="-mx-2 mt-4">{switcher('left')}</div>}
        </div>
        {list}
      </aside>

      <header className="sticky top-0 z-30 flex min-h-16 items-center gap-3 border-b border-[#DAE5E1] bg-white px-4 lg:hidden">
        <Link href="/" aria-label="Needora home"><NeedoraLogo variant="horizontal" size="sm" /></Link>
        {switcher
          ? <div className="ml-auto min-w-0 max-w-[60vw]">{switcher('right')}</div>
          : <p className="min-w-0 flex-1 truncate text-right text-sm font-semibold text-[#546C68]">{name}</p>}
      </header>
      <dialog ref={menu} aria-label="All sections" className="app-sheet" onMouseDown={(event) => { if (event.target === menu.current) menu.current?.close(); }}>
        <div className="flex max-h-[85dvh] flex-col">
          <div className="flex items-center justify-between pl-6 pr-3 pt-3">
            <p className="text-lg font-bold">{kind} dashboard</p>
            <button type="button" aria-label="Close" onClick={() => menu.current?.close()} className="grid h-11 w-11 place-items-center rounded-lg hover:bg-[#F5F8F6]"><X className="h-5 w-5" /></button>
          </div>
          {list}
        </div>
      </dialog>

      <main className="mx-auto w-full min-w-0 max-w-6xl space-y-6 p-4 sm:p-8">{children}</main>

      <TabBar label={`${kind} tabs`} tabs={[
        ...tabs.map(({ id, short, icon, count }) => ({ label: short!, icon, count, current: current === id, onSelect: () => choose(id) })),
        { label: 'More', icon: Menu, current: !tabs.some((tab) => tab.id === current), onSelect: () => menu.current?.showModal() },
      ]} />
    </div>
  );
}
