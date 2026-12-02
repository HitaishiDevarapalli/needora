'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import NeedoraLogo from '@/components/NeedoraLogo';
import AdminShell from '@/components/admin/AdminShell';
import { ConfirmActionDialog } from '@/components/admin/AdminUiPrimitives';
import OverviewAndUsersModules from '@/components/admin/modules/OverviewAndUsersModules';
import MarketplaceAndContentModules from '@/components/admin/modules/MarketplaceAndContentModules';
import OperationsAndSecurityModules from '@/components/admin/modules/OperationsAndSecurityModules';
import { AdminModuleId, AdminRoleKey } from '@/lib/admin/rbac';
import { captureNeedoraError } from '@/lib/telemetry';
import {
  ShieldCheck,
  Lock,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface AdminSessionState {
  userId: string;
  name: string;
  email: string;
  role: AdminRoleKey;
}

export default function AdminPortalPage() {
  const [authChecking, setAuthChecking] = useState(true);
  const [session, setSession] = useState<AdminSessionState | null>(null);
  const [activeModule, setActiveModule] = useState<AdminModuleId>('overview');
  const [globalSearch, setGlobalSearch] = useState('');
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [dataLoading, setDataLoading] = useState(false);

  // Login Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [loginRole, setLoginRole] = useState<AdminRoleKey>('super_admin');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Toast & Destructive Confirmation Dialog State
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmState, setConfirmState] = useState<{
    action: string;
    targetId?: string;
    payload: Record<string, unknown>;
    title: string;
    description: string;
    destructive: boolean;
  } | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const loadSession = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/auth', { cache: 'no-store' });
      const json = await res.json();
      if (json.authenticated && json.session) {
        setSession(json.session);
      } else {
        setSession(null);
      }
    } catch (err) {
      captureNeedoraError('admin.loadSession', err);
    } finally {
      setAuthChecking(false);
    }
  }, []);

  const loadModuleData = useCallback(
    async (modId: AdminModuleId) => {
      if (!session) return;
      setDataLoading(true);
      try {
        const res = await fetch(`/api/admin/dashboard?module=${encodeURIComponent(modId)}`, {
          cache: 'no-store',
        });
        const json = await res.json();
        if (res.ok) {
          setDashboardData(json);
        } else {
          showToast('error', json.error || 'Unable to load module data.');
        }
      } catch (err) {
        captureNeedoraError('admin.loadModuleData', err, { module: modId });
        showToast('error', 'Network error while fetching dashboard records.');
      } finally {
        setDataLoading(false);
      }
    },
    [session]
  );

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    if (session) {
      loadModuleData(activeModule);
    }
  }, [session, activeModule, loadModuleData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    setLoginError('');
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          accessCode,
          requestedRole: loginRole,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.authenticated) {
        setLoginError(json.error || 'Authentication failed.');
        return;
      }
      setSession(json.session);
      showToast('success', `Signed in as ${json.session.name}`);
    } catch (err) {
      captureNeedoraError('admin.login', err);
      setLoginError('Unable to reach authentication server.');
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' }).catch(() => {});
    setSession(null);
    setDashboardData(null);
  };

  const executeServerAction = async (
    action: string,
    targetId: string | undefined,
    payload: Record<string, unknown>
  ) => {
    setActionBusy(true);
    try {
      const res = await fetch('/api/admin/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, targetId, payload }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast('error', json.error || 'Action denied or failed.');
      } else {
        showToast('success', json.message || 'Operation completed.');
        loadModuleData(activeModule);
      }
    } catch (err) {
      captureNeedoraError('admin.action', err, { action });
      showToast('error', 'Server communication error.');
    } finally {
      setActionBusy(false);
      setConfirmState(null);
    }
  };

  const handleRunAction = (
    action: string,
    targetId: string | undefined,
    payload: Record<string, unknown>,
    confirmOpts?: { title: string; description: string; destructive?: boolean }
  ) => {
    if (confirmOpts) {
      setConfirmState({
        action,
        targetId,
        payload,
        title: confirmOpts.title,
        description: confirmOpts.description,
        destructive: confirmOpts.destructive ?? true,
      });
      return;
    }
    executeServerAction(action, targetId, payload);
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="flex items-center gap-2 text-xs font-semibold text-navy-900">
          <Loader2 className="w-4 h-4 animate-spin text-brand-500" />
          <span>Verifying Needora Admin Session...</span>
        </div>
      </div>
    );
  }

  // Admin Sign-In Gate
  if (!session) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-glass p-7 space-y-5">
          <div className="flex items-center justify-between">
            <NeedoraLogo variant="light" size="md" />
            <span className="px-2.5 py-1 rounded-full bg-navy-900 text-white text-[10px] font-bold">
              RBAC PORTAL
            </span>
          </div>

          <div className="space-y-1">
            <h1 className="font-display text-xl font-bold text-navy-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-brand-500" />
              <span>Needora Admin Sign In</span>
            </h1>
            <p className="text-xs text-slate-500">
              Server-verified session authentication with role-based permissions.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-navy-800 mb-1">Admin Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@needora.in"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-navy-800 mb-1">
                Password or Access Passcode
              </label>
              <input
                type="password"
                value={password || accessCode}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setAccessCode(e.target.value);
                }}
                placeholder="Enter admin password / server access code"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-navy-800 mb-1">
                Session Role (Setup / Preview When DB Unseeded)
              </label>
              <select
                value={loginRole}
                onChange={(e) => setLoginRole(e.target.value as AdminRoleKey)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-brand-500"
              >
                <option value="super_admin">Super Admin</option>
                <option value="admin">Admin</option>
                <option value="moderator">Moderator</option>
                <option value="content_manager">Content Manager</option>
                <option value="verification_manager">Verification Manager</option>
              </select>
            </div>

            {loginError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loginBusy}
              className="w-full py-2.5 rounded-xl bg-navy-900 hover:bg-brand-600 text-white font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {loginBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-brand-400" />
              )}
              <span>Sign In to Dashboard</span>
            </button>
          </form>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-navy-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Needora Website</span>
          </Link>
        </div>
      </div>
    );
  }

  const isOverviewOrUsers = ['overview', 'customers', 'retailers', 'providers'].includes(
    activeModule
  );
  const isMarketplaceOrContent = [
    'shops',
    'products',
    'product-categories',
    'shop-categories',
    'service-categories',
    'reels-all',
    'reels-shop',
    'reels-product',
    'reels-service',
    'events',
    'offers',
  ].includes(activeModule);

  const openReportsCount = (dashboardData?.reports || []).filter(
    (r: any) => r.status === 'pending'
  ).length;

  return (
    <>
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl border text-xs font-semibold flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-emerald-600 text-white border-emerald-500'
              : 'bg-rose-600 text-white border-rose-500'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      <AdminShell
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        globalSearch={globalSearch}
        onGlobalSearchChange={setGlobalSearch}
        adminSession={session}
        pendingApprovals={dashboardData?.kpis?.pendingApprovals || 0}
        openReports={openReportsCount}
        unreadNotifications={(dashboardData?.notifications || []).filter((n: any) => !n.isRead).length}
        dbConnected={Boolean(dashboardData?.dbConnected)}
        onLogout={handleLogout}
      >
        {isOverviewOrUsers ? (
          <OverviewAndUsersModules
            activeModule={activeModule}
            data={dashboardData}
            loading={dataLoading}
            onSelectModule={setActiveModule}
            onRunAction={handleRunAction}
          />
        ) : isMarketplaceOrContent ? (
          <MarketplaceAndContentModules
            activeModule={activeModule}
            data={dashboardData}
            loading={dataLoading}
            onSelectModule={setActiveModule}
            onRunAction={handleRunAction}
          />
        ) : (
          <OperationsAndSecurityModules
            activeModule={activeModule}
            data={dashboardData}
            loading={dataLoading}
            adminSession={session}
            onRunAction={handleRunAction}
          />
        )}
      </AdminShell>

      <ConfirmActionDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        destructive={confirmState?.destructive}
        busy={actionBusy}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => {
          if (!confirmState) return;
          executeServerAction(
            confirmState.action,
            confirmState.targetId,
            confirmState.payload
          );
        }}
      />
    </>
  );
}
