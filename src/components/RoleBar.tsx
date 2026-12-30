'use client';

import { turnPushOff } from '@/components/app/push';
import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Store, ShieldCheck, ShoppingBag, Wrench, LogOut } from 'lucide-react';
import type { UnifiedUserSession } from '@/lib/rbac';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

export default function RoleBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<UnifiedUserSession | null>(null);

  useEffect(() => {
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setSession(d?.authenticated ? d.session : null))
      .catch(() => {});
  }, [pathname]);

  if (!session) return null;

  const hasAdmin = session.roles.some((r) =>
    ['super_admin', 'admin', 'moderator', 'content_manager', 'verification_manager'].includes(r)
  );
  const canRetailer = session.retailerStatus !== 'none';
  const canProvider = session.serviceStatus !== 'none';

  if (!hasAdmin && !canRetailer && !canProvider) return null;

  const switchRole = async (requestedRole: string) => {
    const res = await fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'switch_role', requestedRole }),
    });
    const json = await res.json();
    if (res.ok && json.redirectTo) {
      router.push(json.redirectTo);
    }
  };

  const logout = async () => {
    await turnPushOff().catch(() => null);
    await fetch('/api/auth/session', { method: 'DELETE' }).catch(() => {});
    await getSupabaseBrowserClient()?.auth.signOut().catch(() => {});
    window.location.assign('/login');
  };

  return (
    <div className="bg-slate-900 text-white text-xs py-2 px-4 border-b border-slate-800">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-2 h-2 rounded-full bg-blue-400" />
          <span className="font-medium text-slate-300">Approved Role Switcher</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void switchRole('customer')}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" /> Customer
          </button>

          {canRetailer && (
            <button
              type="button"
              onClick={() => void switchRole('retailer_partner')}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-medium text-[#0B7268] hover:bg-slate-800 cursor-pointer"
            >
              <Store className="w-3.5 h-3.5" /> Retailer
            </button>
          )}

          {canProvider && (
            <button
              type="button"
              onClick={() => void switchRole('service_provider')}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-medium text-[#0B7268] hover:bg-slate-800 cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" /> Service Partner
            </button>
          )}

          {hasAdmin && (
            <button
              type="button"
              onClick={() => void switchRole('admin')}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-medium text-blue-300 hover:bg-slate-800 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Admin
            </button>
          )}

          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium text-blue-300 hover:bg-blue-950/50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
