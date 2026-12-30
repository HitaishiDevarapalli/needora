import {
  BadgePercent, Bell, Boxes, Building2, CalendarCheck, CalendarDays, ClipboardList, Clapperboard, CreditCard,
  FileSignature, Flag, GitMerge, Handshake, History, ImageIcon, LayoutDashboard, LayoutTemplate,
  LifeBuoy, MapPin, MessageSquareText, MessagesSquare, Package, Receipt, Repeat, ShieldCheck,
  Shapes, ShoppingBag, Star, Store, Tags, Briefcase, ListTree, User, UserCog, Users, Wrench,
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { AdminModuleSlug } from '@/lib/adminModules';
import { canAccessModule, type AdminModuleId, type AdminRoleKey } from '@/lib/admin/rbac';

/** Every admin page: its address, its permission and where it sits in the menu. */
export interface AdminPage {
  slug: AdminModuleSlug;
  module: AdminModuleId;
  label: string;
  icon: ComponentType<{ className?: string }>;
  /** A second permission that also opens the page. */
  also?: AdminModuleId;
  /** Key into the waiting counts shown beside the label. */
  waiting?: 'shops' | 'services' | 'kyc' | 'reels' | 'orders' | 'reports' | 'tickets';
}

export const ADMIN_NAV: { group: string; pages: AdminPage[] }[] = [
  { group: '', pages: [{ slug: 'dashboard', module: 'overview', label: 'Dashboard', icon: LayoutDashboard }] },
  {
    group: 'To review',
    pages: [
      { slug: 'merchant-verification', module: 'retailer-applications', label: 'Shop applications', icon: Store, waiting: 'shops' },
      { slug: 'service-applications', module: 'service-applications', label: 'Service applications', icon: Wrench, waiting: 'services' },
      { slug: 'kyc-review', module: 'kyc', label: 'KYC documents', icon: ShieldCheck, waiting: 'kyc' },
      { slug: 'reel-moderation', module: 'reels-all', label: 'Reels', icon: Clapperboard, waiting: 'reels' },
      { slug: 'reports-complaints', module: 'reports', label: 'Reports', icon: Flag, waiting: 'reports' },
      { slug: 'support-tickets', module: 'support-tickets', label: 'Support tickets', icon: LifeBuoy, waiting: 'tickets' },
    ],
  },
  {
    group: 'Orders and bookings',
    pages: [
      { slug: 'orders', module: 'orders', label: 'Orders', icon: ShoppingBag, waiting: 'orders' },
      { slug: 'bookings', module: 'bookings', label: 'Service bookings', icon: CalendarCheck },
      { slug: 'enquiries', module: 'enquiries', label: 'Enquiries', icon: MessagesSquare },
      { slug: 'payments', module: 'payments', label: 'Payments', icon: CreditCard },
      { slug: 'offline-sales', module: 'offline-sales', label: 'Walk-in sales', icon: Receipt },
      { slug: 'matching', module: 'matching', label: 'Service requests', icon: GitMerge },
      { slug: 'agreements', module: 'agreements', label: 'Agreements', icon: FileSignature },
    ],
  },
  {
    group: 'People',
    pages: [
      { slug: 'customers', module: 'customers', label: 'Customers', icon: Users },
      { slug: 'merchants', module: 'retailers', also: 'shops', label: 'Shops', icon: Building2 },
      { slug: 'service-partners', module: 'providers', label: 'Service partners', icon: Handshake },
      { slug: 'subscriptions', module: 'subscriptions', label: 'Subscriptions', icon: Repeat },
      { slug: 'locations', module: 'locations', label: 'Map and areas', icon: MapPin },
    ],
  },
  {
    group: 'Catalogue',
    pages: [
      { slug: 'product-moderation', module: 'products', label: 'Products', icon: Package },
      { slug: 'service-moderation', module: 'services', label: 'Services', icon: ClipboardList },
      { slug: 'jobs', module: 'services', label: 'Jobs', icon: Briefcase },
      { slug: 'reviews', module: 'reviews', label: 'Reviews', icon: Star },
      { slug: 'offers-management', module: 'offers', label: 'Offers', icon: BadgePercent },
      { slug: 'events-management', module: 'events', label: 'Events', icon: CalendarDays },
      { slug: 'categories', module: 'product-categories', label: 'Product categories', icon: Tags },
      { slug: 'shop-categories', module: 'shop-categories', label: 'Shop categories', icon: Boxes },
      { slug: 'service-categories', module: 'service-categories', label: 'Service categories', icon: Shapes },
      { slug: 'subcategories', module: 'product-categories', label: 'Subcategories', icon: ListTree },
    ],
  },
  {
    group: 'Website',
    pages: [
      { slug: 'cms', module: 'banners', label: 'Home page', icon: LayoutTemplate },
      { slug: 'banners', module: 'banners', label: 'Banners and campaigns', icon: ImageIcon },
    ],
  },
  {
    group: 'Dora and system',
    pages: [
      { slug: 'ai-monitoring', module: 'ai-monitoring', label: 'Dora conversations', icon: MessageSquareText },
      { slug: 'notifications', module: 'notifications', label: 'Notifications', icon: Bell },
      { slug: 'roles', module: 'roles', label: 'Admin team', icon: UserCog },
      { slug: 'audit-logs', module: 'logs', label: 'Activity log', icon: History },
      { slug: 'profile', module: 'profile', label: 'My profile', icon: User },
    ],
  },
];

/** Older addresses that people may have saved still open the page they meant. */
const ALIASES: Partial<Record<AdminModuleSlug, AdminModuleSlug>> = {
  users: 'customers',
  'business-listings': 'merchants',
  inventory: 'product-moderation',
  'video-moderation': 'reel-moderation',
  analytics: 'dashboard',
  theme: 'cms',
  logos: 'cms',
  seo: 'cms',
  'homepage-builder': 'cms',
  settings: 'profile',
};

export const canOpenPage = (role: AdminRoleKey, page: AdminPage) =>
  canAccessModule(role, page.module) || Boolean(page.also && canAccessModule(role, page.also));

const PAGES = ADMIN_NAV.flatMap((section) => section.pages.map((page) => ({ ...page, group: section.group })));

export function adminPage(slug: string | undefined) {
  const wanted = ALIASES[slug as AdminModuleSlug] || slug;
  return PAGES.find((page) => page.slug === wanted) || PAGES[0];
}
