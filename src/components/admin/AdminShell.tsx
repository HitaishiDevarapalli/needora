'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, ChevronDown, Download, ExternalLink, LogOut, Menu, MessageSquareText, RefreshCw, Search, X } from 'lucide-react';
import TabBar from '@/components/app/TabBar';
import { ANDROID_APPS } from '@/lib/apps';
import NeedoraLogo from '@/components/NeedoraLogo';
import { ADMIN_NAV, canOpenPage, type AdminPage } from '@/lib/admin/nav';
import { ADMIN_ROLE_LABELS, canAccessModule, type AdminRoleKey } from '@/lib/admin/rbac';
import type { AdminModuleSlug } from '@/lib/adminModules';

export type WaitingCounts = Record<NonNullable<AdminPage['waiting']>, number>;

interface Props {
  page: AdminPage & { group: string };
  admin: { name: string; email: string; role: AdminRoleKey };
  waiting: WaitingCounts;
  unread: number;
  updatedAt: Date | null;
  refreshing: boolean;
  onRefresh: () => void;
  onOpen: (slug: AdminModuleSlug) => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

/** The pages an admin needs most on a phone. Everything else is one tap away under Menu. */
const PHONE_TABS: [AdminModuleSlug, string][] = [['dashboard', 'Home'], ['merchant-verification', 'Shops'], ['service-applications', 'Services'], ['orders', 'Orders']];

/** Groups that are long or rarely needed start closed; the one you are in is always open. */
const START_CLOSED = ['Catalogue', 'Website', 'Dora and system'];

function PageMenu({ page, admin, waiting, onOpen, autoFocus = false }: Pick<Props, 'page' | 'admin' | 'waiting' | 'onOpen'> & { autoFocus?: boolean }) {
  const [query, setQuery] = useState('');
  const [closed, setClosed] = useState(START_CLOSED);
  const wanted = query.trim().toLowerCase();
  const follow = (event: React.MouseEvent, slug: AdminModuleSlug) => {
    // A normal click changes page in place; Ctrl or middle click still opens a new tab.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    setQuery('');
    onOpen(slug);
  };

  return (
    <>
      <label className="relative mx-4 mb-3 block">
        <span className="sr-only">Find a page</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#546C68]" />
        <input
          type="search"
          autoFocus={autoFocus}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Find a page"
          className="min-h-10 w-full rounded-lg border border-[#CFDDD8] bg-white pl-9 pr-3 text-base placeholder:text-[#546C68] focus:border-[#0B7268] focus:outline-none focus:ring-2 focus:ring-[#0B7268]/25 sm:text-sm"
        />
      </label>
      <nav aria-label="Admin pages" className="min-h-0 flex-1 overflow-y-auto px-3 pb-6">
        {ADMIN_NAV.map(({ group, pages }) => {
          const list = pages.filter(
            (item) => canOpenPage(admin.role, item) && (!wanted || `${item.label} ${group}`.toLowerCase().includes(wanted))
          );
          if (!list.length) return null;
          const open = !group || Boolean(wanted) || group === page.group || !closed.includes(group);
          const inside = list.reduce((sum, item) => sum + (item.waiting ? waiting[item.waiting] : 0), 0);
          return (
            <div key={group || 'home'} className={group ? 'mt-4' : ''}>
              {group && (
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setClosed((now) => (now.includes(group) ? now.filter((name) => name !== group) : [...now, group]))}
                  className="flex min-h-9 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-[#546C68] hover:text-[#0C2422]"
                >
                  <span className="flex-1">{group}</span>
                  {!open && inside > 0 && <Count value={inside} />}
                  <ChevronDown className={`h-4 w-4 transition-transform ${open ? '' : '-rotate-90'}`} />
                </button>
              )}
              {open && (
                <ul>
                  {list.map((item) => {
                    const current = item.slug === page.slug;
                    const count = item.waiting ? waiting[item.waiting] : 0;
                    return (
                      <li key={item.slug}>
                        <a
                          href={`/admin/${item.slug}`}
                          aria-current={current ? 'page' : undefined}
                          onClick={(event) => follow(event, item.slug)}
                          className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors ${
                            current ? 'bg-[#E3F1EC] text-[#095A54]' : 'text-[#0C2422] hover:bg-[#F5F8F6]'
                          }`}
                        >
                          <item.icon className={`h-[18px] w-[18px] shrink-0 ${current ? 'text-[#0B7268]' : 'text-[#546C68]'}`} />
                          <span className="min-w-0 flex-1">{item.label}</span>
                          {count > 0 && <Count value={count} />}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
        {(!wanted || 'customer feedback answers'.includes(wanted)) && (
          <a href="https://needora-feedback.vercel.app/dashboard" target="_blank" rel="noreferrer" className="mt-4 flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold text-[#0C2422] transition-colors hover:bg-[#F5F8F6]">
            <MessageSquareText className="h-[18px] w-[18px] shrink-0 text-[#546C68]" />
            <span className="min-w-0 flex-1">Customer feedback</span>
            <ExternalLink aria-label="Opens in a new tab" className="h-4 w-4 text-[#546C68]" />
          </a>
        )}
      </nav>
    </>
  );
}

function Count({ value }: { value: number }) {
  return (
    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#FFB627] px-1.5 text-xs font-bold tabular-nums text-[#062B2A]">
      {value > 99 ? '99+' : value}<span className="sr-only"> waiting</span>
    </span>
  );
}

export default function AdminShell({ page, admin, waiting, unread, updatedAt, refreshing, onRefresh, onOpen, onSignOut, children }: Props) {
  const drawer = useRef<HTMLDialogElement>(null);
  const account = useRef<HTMLDetailsElement>(null);
  const open = (slug: AdminModuleSlug) => {
    drawer.current?.close();
    if (account.current) account.current.open = false;
    onOpen(slug);
  };

  useEffect(() => {
    const close = (event: MouseEvent | KeyboardEvent) => {
      const menu = account.current;
      if (!menu?.open) return;
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !menu.contains(event.target as Node)) menu.open = false;
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, []);

  const brand = (
    <Link href="/admin/dashboard" className="flex items-baseline gap-2" onClick={(event) => { event.preventDefault(); open('dashboard'); }}>
      <NeedoraLogo /> <span className="text-sm font-semibold text-[#546C68]">Admin</span>
    </Link>
  );
  const every = ADMIN_NAV.flatMap((group) => group.pages);
  const tabs = PHONE_TABS.flatMap(([slug, label]) => {
    const item = every.find((entry) => entry.slug === slug);
    if (!item || !canOpenPage(admin.role, item)) return [];
    return [{ label, icon: item.icon, current: page.slug === slug, count: item.waiting ? waiting[item.waiting] : 0, onSelect: () => open(slug) }];
  });
  const iconButton = 'relative grid h-11 w-11 shrink-0 place-items-center rounded-lg text-[#2C4643] hover:bg-[#E3F1EC]';

  return (
    <div className="min-h-dvh bg-white text-[#0C2422] lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-[#DAE5E1] bg-white lg:flex">
        <div className="px-5 pb-5 pt-6">{brand}</div>
        <PageMenu page={page} admin={admin} waiting={waiting} onOpen={open} />
      </aside>

      <dialog
        ref={drawer}
        aria-label="Admin menu"
        onMouseDown={(event) => { if (event.target === drawer.current) drawer.current?.close(); }}
        className="m-0 h-dvh max-h-none w-[min(320px,88vw)] max-w-none bg-white p-0 backdrop:bg-[#062B2A]/60 lg:hidden"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between py-3 pl-5 pr-2">
            {brand}
            <button type="button" aria-label="Close menu" onClick={() => drawer.current?.close()} className="grid h-11 w-11 place-items-center rounded-lg hover:bg-[#F5F8F6]"><X className="h-5 w-5" /></button>
          </div>
          <PageMenu page={page} admin={admin} waiting={waiting} onOpen={open} />
        </div>
      </dialog>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex min-h-16 items-center gap-1 border-b border-[#DAE5E1] bg-white px-3 sm:px-6">
          <button type="button" aria-label="Open menu" onClick={() => drawer.current?.showModal()} className={`${iconButton} lg:hidden`}><Menu className="h-5 w-5" /></button>
          <h1 className="min-w-0 flex-1 truncate text-lg font-bold tracking-tight text-[#0A3B39] sm:text-xl">{page.label}</h1>
          <button type="button" onClick={onRefresh} disabled={refreshing} aria-label="Refresh" className="flex h-11 items-center gap-2 rounded-lg px-3 text-sm text-[#546C68] hover:bg-[#E3F1EC] hover:text-[#0A3B39]">
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden tabular-nums md:inline">{updatedAt ? `Updated ${updatedAt.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}` : 'Refresh'}</span>
          </button>
          <Link href="/" target="_blank" className="hidden h-11 items-center gap-2 rounded-lg px-3 text-sm text-[#546C68] hover:bg-[#E3F1EC] hover:text-[#0A3B39] sm:flex">
            <ExternalLink className="h-4 w-4" /> View site
          </Link>
          {canAccessModule(admin.role, 'notifications') && (
            <button type="button" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'} onClick={() => open('notifications')} className={iconButton}>
              <Bell className="h-5 w-5" />
              {unread > 0 && <span aria-hidden className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-[#FFB627] px-1 text-[11px] font-bold tabular-nums text-[#062B2A]">{unread > 9 ? '9+' : unread}</span>}
            </button>
          )}
          <details ref={account} className="relative">
            <summary aria-label="Your account" className="flex h-11 cursor-pointer list-none items-center gap-2 rounded-lg pl-1 pr-2 hover:bg-[#E3F1EC] [&::-webkit-details-marker]:hidden">
              <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-[#0A3B39] text-sm font-bold text-white">{(admin.name || admin.email).charAt(0).toUpperCase()}</span>
              <ChevronDown className="hidden h-4 w-4 text-[#546C68] sm:block" />
            </summary>
            <div className="absolute right-0 top-full z-40 mt-2 w-64 rounded-xl border border-[#DAE5E1] bg-white p-2 shadow-[0_18px_40px_-20px_rgba(6,43,42,0.35)]">
              <p className="px-3 py-2 text-sm"><span className="block font-bold text-[#0C2422]">{admin.name}</span><span className="block text-[#546C68] [overflow-wrap:anywhere]">{admin.email}</span><span className="block text-[#546C68]">{ADMIN_ROLE_LABELS[admin.role]}</span></p>
              <button type="button" onClick={() => open('profile')} className="flex min-h-10 w-full items-center rounded-lg px-3 text-sm font-semibold text-[#2C4643] hover:bg-[#F5F8F6]">My profile</button>
              <a href={ANDROID_APPS.admin.file} download={ANDROID_APPS.admin.name} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[#2C4643] hover:bg-[#F5F8F6]"><Download className="h-4 w-4" /> Admin app for Android</a>
              <button type="button" onClick={onSignOut} className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-sm font-semibold text-[#B42318] hover:bg-[#FEF3F2]"><LogOut className="h-4 w-4" /> Sign out</button>
            </div>
          </details>
        </header>
        <main className="mx-auto w-full max-w-[1400px] px-3 py-5 sm:px-6 sm:py-7">{children}</main>
      </div>
      <TabBar label="Admin tabs" tabs={[...tabs, { label: 'Menu', icon: Menu, current: !tabs.some((tab) => tab.current), onSelect: () => drawer.current?.showModal() }]} />
    </div>
  );
}
