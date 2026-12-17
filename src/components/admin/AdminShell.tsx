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
        { id: 'services', label: 'Service moderation', icon: Wrench },
        { id: 'reviews', label: 'Purchase & booking reviews', icon: MessageSquare },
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
        { id: 'banners', label: 'Homepage banners', icon: Flag },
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
        { id: 'offline-sales', label: 'Offline Walk-in Sales', icon: ShoppingBag },
        { id: 'bookings', label: 'Service bookings', icon: Calendar },
        { id: 'payments', label: 'Payments', icon: ShoppingBag },
        { id: 'subscriptions', label: 'Subscriptions', icon: History },
        { id: 'enquiries', label: 'Customer Enquiries', icon: MessageSquare },
        { id: 'support-tickets', label: 'Support Tickets', icon: MessageSquare },
        { id: 'matching', label: 'Provider Matching', icon: GitMerge },
        { id: 'locations', label: 'Locations & OpenStreetMap', icon: MapPin },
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

export default function AdminShell({activeModule,onSelectModule,globalSearch,onGlobalSearchChange,adminSession,pendingApprovals,openReports,unreadNotifications,dbConnected,onLogout,children}:AdminShellProps){
 const[mobile,setMobile]=useState(false);const[expanded,setExpanded]=useState<string[]>(['Partner Management','User Management']);
 const groups=buildAdminSidebar(pendingApprovals,openReports).map(group=>({...group,items:group.items.filter(item=>canAccessModule(adminSession.role,item.id))})).filter(group=>group.items.length);
 const activeGroup=groups.find(group=>group.items.some(item=>item.id===activeModule));const activeLabel=activeGroup?.items.find(item=>item.id===activeModule)?.label||'Workspace';
 const choose=(id:AdminModuleId)=>{onSelectModule(id);setMobile(false);onGlobalSearchChange('');};
 const side=<><div className="admin-brand"><Link href="/"><NeedoraLogo variant="horizontal"/></Link><span>WORKSPACE</span><button aria-label="Close navigation" onClick={()=>setMobile(false)}><X size={18}/></button></div><div className="admin-workspace-label"><span className="live-dot"/> THE LOCAL COLLECTIVE</div><nav aria-label="Admin navigation">{groups.map(group=>{const open=group===activeGroup||expanded.includes(group.group)||!!globalSearch;const items=group.items.filter(item=>!globalSearch||item.label.toLowerCase().includes(globalSearch.toLowerCase())||group.group.toLowerCase().includes(globalSearch.toLowerCase()));if(!items.length)return null;return <div className="admin-nav-group" key={group.group}>{items.length===1&&group.group==='Overview'?null:<button className="admin-group-toggle" aria-expanded={open} onClick={()=>setExpanded(current=>current.includes(group.group)?current.filter(value=>value!==group.group):[...current,group.group])}>{group.group}<ChevronDown className={open?'rotated':''}/></button>}{(open||group.group==='Overview')&&items.map(item=><button key={item.id} className={'admin-nav-item '+(activeModule===item.id?'active':'')} onClick={()=>choose(item.id)} aria-current={activeModule===item.id?'page':undefined}><item.icon className="admin-nav-icon"/><span>{item.label.replace('Shop / Business Listings','Business listings').replace('Locations & OpenStreetMap','Locations')}</span>{!!item.badgeCount&&<b>{item.badgeCount}</b>}</button>)}</div>;})}{['admin','super_admin','content_manager'].includes(adminSession.role)&&<div className="admin-nav-group"><span className="admin-nav-caption">YOUR WEBSITE</span><Link className="admin-nav-item" href="/admin/cms"><Layers className="admin-nav-icon"/> Website studio</Link><Link className="admin-nav-item" href="/admin/banners"><Flag className="admin-nav-icon"/> Campaign reviews</Link></div>}</nav><div className="admin-sidebar-bottom"><Link href="/" target="_blank">View your marketplace <ChevronRight size={14}/></Link><button onClick={onLogout}><LogOut size={15}/> Sign out</button></div></>;
 return <div className="premium-admin"><aside className="admin-sidebar">{side}</aside>{mobile&&<div className="admin-mobile-backdrop" onClick={()=>setMobile(false)}><aside className="admin-sidebar mobile" onClick={event=>event.stopPropagation()}>{side}</aside></div>}<div className="admin-frame"><header className="admin-topbar"><div><button className="admin-mobile-toggle" aria-label="Open admin navigation" onClick={()=>setMobile(true)}><Menu size={20}/></button><span className="admin-breadcrumb">Workspace <ChevronRight size={12}/> <strong>{activeLabel}</strong></span></div><div className="admin-topbar-actions"><label className="admin-workspace-search"><Search size={15}/><input aria-label="Find a workspace module" value={globalSearch} onChange={event=>onGlobalSearchChange(event.target.value)} placeholder="Find a workspace…"/></label><span className={'admin-connection '+(dbConnected?'online':'')}><span/>{dbConnected?'Live workspace':'Connecting'}</span>{canAccessModule(adminSession.role,'notifications')&&<button className="admin-notification-button" aria-label="Open notifications" onClick={()=>choose('notifications')}><Bell size={19}/>{unreadNotifications>0&&<b>{unreadNotifications}</b>}</button>}<button className="admin-profile-button" onClick={()=>choose('profile')}><span>{adminSession.name.charAt(0).toUpperCase()}</span><div><strong>{adminSession.name}</strong><small>{ADMIN_ROLE_LABELS[adminSession.role]}</small></div><ChevronDown size={13}/></button></div></header><main className="admin-main">{children}</main><footer className="admin-workspace-footer"><span>Needora workspace · A little more local.</span><span>Connected with Supabase</span></footer></div></div>;
}
