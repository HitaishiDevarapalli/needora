'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRightLeft, LogOut, ShieldCheck, Store, User, Wrench } from 'lucide-react';
import {
  PlatformRole,
  UnifiedUserSession,
  getApprovedSwitchableRoles,
  normalizePlatformRole,
} from '@/lib/rbac';
import { logoutAllPortals, switchActivePortalRole } from '@/lib/auth/clientAuth';

const ROLE_META: Record<
  string,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  customer: { label: 'Customer', icon: User },
  retailer_partner: { label: 'Retailer', icon: Store },
  service_provider: { label: 'Service Partner', icon: Wrench },
  service_partner: { label: 'Service Partner', icon: Wrench },
  admin: { label: 'Admin CMS', icon: ShieldCheck },
  super_admin: { label: 'Super Admin', icon: ShieldCheck },
};

export default function RoleSwitcherMenu({
  compact = false,
  dark = false,
}: {
  compact?: boolean;
  dark?: boolean;
}) {
  const router = useRouter();
  const [session, setSession] = useState<UnifiedUserSession | null>(null);
  const [approvedRoles, setApprovedRoles] = useState<PlatformRole[]>([]);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (json?.authenticated && json.session) {
          setSession(json.session);
          setApprovedRoles(
            Array.isArray(json.approvedRoles)
              ? json.approvedRoles
              : getApprovedSwitchableRoles(json.session)
          );
        }
      })
      .catch(() => {});
  }, []);

  if (!session) return null;

  const activeNormalized = normalizePlatformRole(session.activeRole || 'customer');

  const handleSwitch = async (role: PlatformRole) => {
    setSwitching(true);
    const res = await switchActivePortalRole(role);
    setSwitching(false);
    if (res.redirectTo) {
      router.push(res.redirectTo);
      router.refresh();
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {approvedRoles.length > 1 && (
        <div
          className={`inline-flex items-center gap-1 rounded-xl border px-2 py-1 text-xs ${
            dark
              ? 'border-slate-700 bg-slate-800 text-slate-200'
              : 'border-slate-200 bg-slate-50 text-slate-700'
          }`}
        >
          <ArrowRightLeft className="h-3.5 w-3.5 text-brand-500 shrink-0" />
          {!compact && <span className="font-semibold hidden sm:inline mr-1">Switch:</span>}
          {approvedRoles.map((role) => {
            const norm = normalizePlatformRole(role);
            const meta = ROLE_META[norm] || ROLE_META.customer;
            const Icon = meta.icon;
            const active = activeNormalized === norm;
            return (
              <button
                key={norm}
                type="button"
                disabled={switching || active}
                onClick={() => handleSwitch(norm)}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                  active
                    ? 'bg-brand-500 text-white'
                    : dark
                      ? 'text-slate-300 hover:bg-slate-700'
                      : 'text-navy-900 hover:bg-slate-200'
                }`}
              >
                <Icon className="h-3 w-3" />
                {meta.label}
              </button>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={() => logoutAllPortals('/auth/login')}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
          dark
            ? 'border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
            : 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
        }`}
      >
        <LogOut className="h-3.5 w-3.5" />
        Sign Out
      </button>
    </div>
  );
}
