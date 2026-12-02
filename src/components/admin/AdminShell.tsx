'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import NeedoraLogo from '@/components/NeedoraLogo';
import {
  LayoutDashboard,
  Users,
  Store,
  Wrench,
  Building2,
  Package,
  Layers,
  Tag,
  Clapperboard,
  Film,
  Calendar,
  Percent,
  Sparkles,
  MessageSquareText,
  GitMerge,
  FileSignature,
  MapPin,
  Bell,
  Flag,
  ShieldCheck,
  ShoppingBag,
  MessageSquare,
  UserCog,
  History,
  Settings,
  User,
  LogOut,
  Menu,
  X,
  Search,
  ChevronRight,
  ChevronDown,
  Lock,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import {
  ADMIN_ROLE_LABELS,
  AdminModuleId,
  AdminRoleKey,
  canAccessModule,
} from '@/lib/admin/rbac';

export interface SidebarGroup {
  group: string;
  items: {
    id: AdminModuleId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeCount?: number;
  }[];
}

export function buildAdminSidebar(pendingApprovals: number, openReports: number): SidebarGroup[] {
  return [
    {
      group: 'Overview',
      items: [{ id: 'overview', label: 'Dashboard', icon: LayoutDashboard }],
    },
    {
      group: 'User Management',
      items: [
        { id: 'customers', label: 'Customers', icon: Users },
        { id: 'retailers', label: 'Retailer Partners', icon: Store },
        { id: 'providers', label: 'Service Providers', icon: Wrench },
      ],
    },
    {
      group: 'Marketplace Management',
      items: [
        { id: 'shops', label: 'Shops / Business Listings', icon: Building2 },
        { id: 'products', label: 'Products', icon: Package },
        { id: 'product-categories', label: 'Product Categories', icon: Layers },
        { id: 'shop-categories', label: 'Shop Categories', icon: Tag },
        { id: 'service-categories', label: 'Service Categories', icon: Wrench },
      ],
    },
    {
      group: 'Content Management',
      items: [
        { id: 'reels-all', label: 'All Reels', icon: Clapperboard },
        { id: 'reels-shop', label: 'Shop Reels', icon: Film },
        { id: 'reels-product', label: 'Product Reels', icon: Film },
        { id: 'reels-service', label: 'Service Reels', icon: Film },
        { id: 'events', label: 'Events Management', icon: Calendar },
        { id: 'offers', label: 'Offers & Promotions', icon: Percent },
      ],
    },
    {
      group: 'Partner Management',
      items: [
        { id: 'retailer-applications', label: 'Retailer Applications', icon: Store },
        { id: 'service-applications', label: 'Service Partner Applications', icon: Wrench },
        {
          id: 'kyc',
          label: 'KYC Verification',
          icon: ShieldCheck,
          badgeCount: pendingApprovals > 0 ? pendingApprovals : undefined,
        },
        { id: 'agreements', label: 'Partner Agreements', icon: FileSignature },
      ],
    },
    {
      group: 'Platform Operations',
      items: [
        { id: 'orders', label: 'All Orders', icon: ShoppingBag },
        { id: 'enquiries', label: 'Customer Enquiries', icon: MessageSquare },
        { id: 'matching', label: 'Provider Matching', icon: GitMerge },
        { id: 'locations', label: 'Locations & Google Maps', icon: MapPin },
        { id: 'notifications', label: 'Notifications', icon: Bell },
        {
          id: 'reports',
          label: 'Reports & Feedback',
          icon: Flag,
          badgeCount: openReports > 0 ? openReports : undefined,
        },
      ],
    },
    {
      group: 'AI Monitoring',
      items: [
        { id: 'dora-ai', label: 'Dora AI Management', icon: Sparkles },
        { id: 'ai-monitoring', label: 'AI Conversations / Search', icon: MessageSquareText },
      ],
    },
    {
      group: 'Security & Administration',
      items: [
        { id: 'roles', label: 'Admin Roles & Permissions', icon: UserCog },
        { id: 'logs', label: 'Activity Logs', icon: History },
        { id: 'settings', label: 'Platform Settings', icon: Settings },
      ],
    },
    {
      group: 'Account',
      items: [{ id: 'profile', label: 'Admin Profile', icon: User }],
    },
  ];
}

interface AdminShellProps {
  activeModule: AdminModuleId;
  onSelectModule: (id: AdminModuleId) => void;
  globalSearch: string;
  onGlobalSearchChange: (q: string) => void;
  adminSession: {
    name: string;
    email: string;
    role: AdminRoleKey;
  };
  pendingApprovals: number;
  openReports: number;
  unreadNotifications: number;
  dbConnected: boolean;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function AdminShell({
  activeModule,
  onSelectModule,
  globalSearch,
  onGlobalSearchChange,
  adminSession,
  pendingApprovals,
  openReports,
  unreadNotifications,
  dbConnected,
  onLogout,
  children,
}: AdminShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const groups = buildAdminSidebar(pendingApprovals, openReports);

  let activeGroupLabel = 'Overview';
  let activeModuleLabel = 'Dashboard';
  for (const g of groups) {
    const match = g.items.find((i) => i.id === activeModule);
    if (match) {
      activeGroupLabel = g.group;
      activeModuleLabel = match.label;
      break;
    }
  }

  const handleNavClick = (id: AdminModuleId) => {
    onSelectModule(id);
    setMobileOpen(false);
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      {/* Brand Header */}
      <div className="h-16 px-4 border-b border-slate-100 flex items-center justify-between shrink-0">
        <Link href="/" className="flex items-center gap-2 min-w-0">
          {collapsed ? (
            <img src="/icon.png" alt="Needora" className="w-8 h-8 rounded-lg" />
          ) : (
            <NeedoraLogo variant="light" size="sm" className="!h-6" />
          )}
        </Link>
        {!collapsed && (
          <span className="px-2 py-0.5 rounded-full bg-navy-900 text-white text-[10px] font-bold">
            ADMIN
          </span>
        )}
      </div>

      {/* Scrollable Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Admin Navigation">
        {groups.map((group) => (
          <div key={group.group}>
            {!collapsed && (
              <div className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {group.group}
              </div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                const allowed = canAccessModule(adminSession.role, item.id);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    title={collapsed ? item.label : undefined}
                    className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                      active
                        ? 'bg-navy-900 text-white font-semibold shadow-sm'
                        : allowed
                        ? 'text-navy-800/85 hover:bg-slate-100'
                        : 'text-slate-400 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-brand-400' : allowed ? 'text-slate-500' : 'text-slate-300'
                        }`}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </span>

                    {!collapsed && !allowed && <Lock className="w-3 h-3 text-slate-300 shrink-0" />}
                    {!collapsed && allowed && item.badgeCount !== undefined && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                          active ? 'bg-brand-500 text-white' : 'bg-brand-50 text-brand-700'
                        }`}
                      >
                        {item.badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Logout Button */}
      <div className="p-3 border-t border-slate-100 shrink-0">
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex text-navy-900">
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden lg:block fixed inset-y-0 left-0 z-30 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {SidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-navy-950/50 backdrop-blur-xs flex"
          onClick={() => setMobileOpen(false)}
        >
          <div className="w-64 h-full relative" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 z-10 p-1.5 rounded-lg bg-slate-100 text-navy-900"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Frame */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? 'lg:pl-[72px]' : 'lg:pl-64'
        }`}
      >
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between gap-3">
          {/* Left: Collapse Toggle + Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-navy-900 hover:bg-slate-50 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="hidden lg:inline-flex p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-navy-900 hover:bg-slate-50 cursor-pointer"
              aria-label="Collapse or expand sidebar"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>

            <nav className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 truncate">
              <span className="font-medium text-slate-400">Admin</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span>{activeGroupLabel}</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span className="font-bold text-navy-900 truncate">{activeModuleLabel}</span>
            </nav>
          </div>

          {/* Right: Global Search + DB Badge + Quick Actions + Bell + Profile */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="relative hidden md:block">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="Global search across platform..."
                className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-navy-900 focus:outline-none focus:bg-white focus:border-brand-500 w-56 lg:w-64"
              />
            </div>

            <span
              className={`hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                dbConnected
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-brand-50 text-brand-700 border-brand-200'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  dbConnected ? 'bg-emerald-500' : 'bg-brand-500'
                }`}
              />
              {dbConnected ? 'DB Connected' : 'DB Unconfigured'}
            </span>

            {/* Quick Actions */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setQuickActionsOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Quick Action</span>
              </button>
              {quickActionsOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-40 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickActionsOpen(false);
                      onSelectModule('events');
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 font-medium text-navy-900 cursor-pointer"
                  >
                    + Create Local Event
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickActionsOpen(false);
                      onSelectModule('notifications');
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 font-medium text-navy-900 cursor-pointer"
                  >
                    + Broadcast Notification
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuickActionsOpen(false);
                      onSelectModule('kyc');
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 font-medium text-navy-900 cursor-pointer"
                  >
                    Review Pending KYC
                  </button>
                </div>
              )}
            </div>

            {/* Notification Bell */}
            <button
              type="button"
              onClick={() => onSelectModule('notifications')}
              className="relative p-2 rounded-xl border border-slate-200 text-navy-800 hover:bg-slate-50 cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {(unreadNotifications > 0 || pendingApprovals > 0) && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-brand-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadNotifications + pendingApprovals}
                </span>
              )}
            </button>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((o) => !o)}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer"
              >
                <span className="w-7 h-7 rounded-lg bg-navy-900 text-white text-xs font-bold flex items-center justify-center">
                  {adminSession.name.charAt(0).toUpperCase()}
                </span>
                <div className="hidden sm:block text-left">
                  <div className="text-[11px] font-bold text-navy-900 leading-none">
                    {adminSession.name}
                  </div>
                  <div className="text-[10px] text-brand-600 font-semibold leading-tight mt-0.5">
                    {ADMIN_ROLE_LABELS[adminSession.role]}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-slate-100 py-1.5 z-40 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onSelectModule('profile');
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 font-medium text-navy-900 cursor-pointer"
                  >
                    Admin Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onSelectModule('settings');
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 font-medium text-navy-900 cursor-pointer"
                  >
                    Platform Settings
                  </button>
                  <div className="border-t border-slate-100 my-1" />
                  <button
                    type="button"
                    onClick={onLogout}
                    className="w-full text-left px-4 py-2 hover:bg-rose-50 font-semibold text-rose-600 cursor-pointer"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Central Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
