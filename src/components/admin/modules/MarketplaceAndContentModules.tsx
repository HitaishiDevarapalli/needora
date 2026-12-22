'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Trash2,
  Play,
  Plus,
  ShieldCheck,
  Calendar,
  MapPin,
  X,
} from 'lucide-react';
import {
  ReusableDataTable,
  StatusBadge,
  DataColumn,
} from '@/components/admin/AdminUiPrimitives';
import { AdminModuleId } from '@/lib/admin/rbac';

interface MarketplaceAndContentProps {
  activeModule: AdminModuleId;
  data: any;
  loading: boolean;
  onSelectModule: (id: AdminModuleId) => void;
  onRunAction: (
    action: string,
    targetId: string | undefined,
    payload: Record<string, unknown>,
    confirmOpts?: { title: string; description: string; destructive?: boolean }
  ) => void;
}

export default function MarketplaceAndContentModules({
  activeModule,
  data,
  loading,
  onSelectModule,
  onRunAction,
}: MarketplaceAndContentProps) {
  const [previewReel, setPreviewReel] = useState<any | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newEventForm, setNewEventForm] = useState({
    title: '',
    category: 'Food & Music',
    venue: '',
    city: 'Nidamanuru',
    offerTag: '',
    bannerUrl: '',
    startDate: '',
    endDate: '',
    description: '',
  });

  // C1. SHOPS / BUSINESS LISTINGS
  if (activeModule === 'shops') {
    const cols: DataColumn<any>[] = [
      {
        key: 'name',
        label: 'Shop Name',
        sortable: true,
        sortValue: (r) => r.name,
        render: (r) => (
          <div>
            <div className="font-bold text-navy-900">{r.name}</div>
            <div className="text-[11px] text-slate-500">
              {r.category} &bull; /{r.slug}
            </div>
          </div>
        ),
      },
      {
        key: 'location',
        label: 'Location',
        render: (r) => (
          <span>
            {r.locality}, {r.city}
          </span>
        ),
      },
      {
        key: 'stats',
        label: 'Catalog & Leads',
        render: (r) => (
          <span>
            {r.productsCount} products &bull; {r.enquiriesCount} enquiries
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Status / Visibility',
        render: (r) => (
          <div className="flex items-center gap-1.5">
            <StatusBadge status={r.status} />
            {r.verified && <ShieldCheck className="w-4 h-4 text-emerald-600" />}
          </div>
        ),
      },
      {
        key: 'actions',
        label: 'Actions',
        render: (r) => (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onRunAction('toggle_business_verify', r.id, { verified: !r.verified })
              }
              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
            >
              {r.verified ? 'Unverify' : 'Verify'}
            </button>
            <button
              type="button"
              onClick={() =>
                onRunAction('update_business_status', r.id, {
                  status: r.status === 'active' ? 'suspended' : 'active',
                })
              }
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-navy-900 text-[11px] font-semibold cursor-pointer"
            >
              {r.status === 'active' ? 'Hide' : 'Publish'}
            </button>
          </div>
        ),
      },
    ];

    return (
      <ReusableDataTable
        title="Shops & Business Listings"
        subtitle="Manage shop visibility, verification badges, locations, and categories."
        rows={data?.shops || []}
        columns={cols}
        loading={loading}
        dbConnected={data?.dbConnected}
        searchPlaceholder="Search shop name or city..."
        filterOptions={[
          { label: 'Active', value: 'active' },
          { label: 'Pending', value: 'pending' },
          { label: 'Suspended', value: 'suspended' },
        ]}
        getFilterValue={(r) => r.status}
        getSearchText={(r) => `${r.name} ${r.category} ${r.city} ${r.locality}`}
      />
    );
  }

  // C2. PRODUCTS MANAGEMENT
  if (activeModule === 'products') {
    const cols: DataColumn<any>[] = [
      {
        key: 'name',
        label: 'Product / Brand & Model',
        sortable: true,
        sortValue: (r) => r.name,
        render: (r) => (
          <div>
            <div className="font-bold text-navy-900">{r.name}</div>
            <div className="text-[11px] text-slate-500">
              Brand: {r.brand} &bull; Model: {r.modelName}
            </div>
          </div>
        ),
      },
      {
        key: 'retailer',
        label: 'Retailer / Category',
        render: (r) => (
          <div>
            <div className="font-medium text-navy-800">{r.retailerName}</div>
            <div className="text-[11px] text-slate-500">{r.category}</div>
          </div>
        ),
      },
      {
        key: 'price',
        label: 'Indicative Price',
        render: (r) => (
          <span className="font-bold text-navy-900">
            {r.price !== null && r.price !== undefined
              ? `${r.currency} ${Number(r.price).toLocaleString('en-IN')}`
              : 'Contact for price'}
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Availability & Status',
        render: (r) => (
          <div className="flex flex-wrap gap-1">
            <StatusBadge status={r.listingStatus} />
            <StatusBadge status={r.availabilityStatus} />
          </div>
        ),
      },
      {
        key: 'actions',
        label: 'Actions',
        render: (r) => (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onRunAction('update_product_status', r.id, { listingStatus: 'published' })
              }
              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold cursor-pointer"
            >
              Approve
            </button>
            <button
              type="button"
              onClick={() =>
                onRunAction('update_product_status', r.id, { listingStatus: 'rejected' })
              }
              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-semibold cursor-pointer"
            >
              Reject
            </button>
          </div>
        ),
      },
    ];

    return (
      <ReusableDataTable
        title="Products Catalog Management"
        subtitle="Audit product images, brands, models, prices, retailer links, and availability."
        rows={data?.products || []}
        columns={cols}
        loading={loading}
        dbConnected={data?.dbConnected}
        searchPlaceholder="Search product, brand, retailer..."
        filterOptions={[
          { label: 'Published', value: 'published' },
          { label: 'Pending', value: 'pending' },
          { label: 'Rejected', value: 'rejected' },
        ]}
        getFilterValue={(r) => r.listingStatus}
        getSearchText={(r) => `${r.name} ${r.brand} ${r.retailerName} ${r.category}`}
      />
    );
  }

  // C3-C5. CATEGORIES MANAGEMENT (Shop / Product / Service)
  if (
    activeModule === 'shop-categories' ||
    activeModule === 'product-categories' ||
    activeModule === 'service-categories'
  ) {
    const typeKey =
      activeModule === 'shop-categories'
        ? 'shop'
        : activeModule === 'product-categories'
        ? 'product'
        : 'service';
    const filteredCats = (data?.categories || []).filter(
      (c: any) => (c.categoryType || 'shop').toLowerCase() === typeKey
    );

    const cols: DataColumn<any>[] = [
      {
        key: 'name',
        label: 'Category Name',
        sortable: true,
        sortValue: (r) => r.name,
        render: (r) => (
          <div>
            <div className="font-bold text-navy-900">{r.name}</div>
            <div className="text-[11px] text-slate-500">/{r.slug}</div>
          </div>
        ),
      },
      { key: 'businessesCount', label: 'Listings', render: (r) => <span>{r.businessesCount}</span> },
      { key: 'enquiriesCount', label: 'Enquiries', render: (r) => <span>{r.enquiriesCount}</span> },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    ];

    return (
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center gap-3">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder={`Add new ${typeKey} category name...`}
            className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-navy-900 focus:outline-none focus:border-brand-500"
          />
          <button
            type="button"
            onClick={() => {
              if (!newCategoryName.trim()) return;
              onRunAction('create_category', undefined, {
                name: newCategoryName.trim(),
                categoryType: typeKey,
              });
              setNewCategoryName('');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 hover:bg-brand-600 text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Category</span>
          </button>
        </div>

        <ReusableDataTable
          title={`${typeKey.charAt(0).toUpperCase() + typeKey.slice(1)} Categories`}
          subtitle={`Organize marketplace ${typeKey} discovery taxonomy.`}
          rows={filteredCats}
          columns={cols}
          loading={loading}
          dbConnected={data?.dbConnected}
          getSearchText={(r) => `${r.name} ${r.slug}`}
        />
      </div>
    );
  }

  // D1-D4. REELS MANAGEMENT (All / Shop / Product / Service tabs)
  if (
    activeModule === 'reels-all' ||
    activeModule === 'reels-shop' ||
    activeModule === 'reels-product' ||
    activeModule === 'reels-service'
  ) {
    const typeFilter =
      activeModule === 'reels-shop'
        ? 'shop'
        : activeModule === 'reels-product'
        ? 'product'
        : activeModule === 'reels-service'
        ? 'service'
        : 'all';

    const reels = (data?.reels || []).filter((r: any) =>
      typeFilter === 'all' ? true : (r.reelType || 'shop').toLowerCase() === typeFilter
    );

    const cols: DataColumn<any>[] = [
      {
        key: 'caption',
        label: 'Reel & Caption',
        render: (r) => (
          <div>
            <div className="font-bold text-navy-900 line-clamp-1">{r.caption}</div>
            <div className="text-[11px] text-slate-500">
              {r.businessName} &bull; Author: {r.authorName}
            </div>
          </div>
        ),
      },
      {
        key: 'reelType',
        label: 'Type',
        render: (r) => (
          <span className="px-2.5 py-0.5 rounded-full bg-navy-50 text-navy-900 text-[11px] font-semibold capitalize">
            {r.reelType}
          </span>
        ),
      },
      {
        key: 'engagement',
        label: 'Engagement',
        render: (r) => (
          <span>
            {r.views} views &bull; {r.likes} likes &bull; {r.reportsCount} reports
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        render: (r) => <StatusBadge status={r.publicationStatus} />,
      },
      {
        key: 'actions',
        label: 'Moderation',
        render: (r) => (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPreviewReel(r)}
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-navy-900 cursor-pointer"
              title="Preview video"
            >
              <Play className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onRunAction('moderate_reel', r.id, { publicationStatus: 'published' })
              }
              className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer"
              title="Approve reel"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onRunAction('moderate_reel', r.id, { publicationStatus: 'rejected' })
              }
              className="p-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 cursor-pointer"
              title="Reject reel"
            >
              <XCircle className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onRunAction(
                  'moderate_reel',
                  r.id,
                  { publicationStatus: 'removed' },
                  {
                    title: 'Remove Inappropriate Reel?',
                    description: `Remove reel "${r.caption}" from public feeds immediately.`,
                    destructive: true,
                  }
                )
              }
              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
              title="Remove reel"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ),
      },
    ];

    return (
      <div className="space-y-4">
        {/* 4 Dedicated Reel Moderation Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'reels-all', label: 'All Reels' },
            { id: 'reels-shop', label: 'Shop Reels' },
            { id: 'reels-product', label: 'Product Reels' },
            { id: 'reels-service', label: 'Service Reels' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectModule(tab.id as AdminModuleId)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                activeModule === tab.id
                  ? 'bg-navy-900 text-white'
                  : 'bg-white border border-slate-200 text-navy-800 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <ReusableDataTable
          title="Reels Moderation & Engagement"
          subtitle="Preview uploaded videos, verify retailer/product/provider links, approve, reject, or remove reported content."
          rows={reels}
          columns={cols}
          loading={loading}
          dbConnected={data?.dbConnected}
          searchPlaceholder="Search reel caption, business..."
          filterOptions={[
            { label: 'Published', value: 'published' },
            { label: 'Pending', value: 'pending' },
            { label: 'Rejected', value: 'rejected' },
            { label: 'Removed', value: 'removed' },
          ]}
          getFilterValue={(r) => r.publicationStatus}
          getSearchText={(r) => `${r.caption} ${r.businessName} ${r.authorName}`}
        />

        {previewReel && (
          <div className="fixed inset-0 z-50 bg-navy-950/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-md p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-navy-900 text-sm">Reel Preview</h3>
                <button
                  type="button"
                  onClick={() => setPreviewReel(null)}
                  className="p-1 text-slate-400 hover:text-navy-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {previewReel.playbackUrl ? (
                <video
                  src={previewReel.playbackUrl}
                  controls
                  className="w-full max-h-72 rounded-xl bg-black"
                />
              ) : (
                <div className="h-48 rounded-xl bg-slate-100 flex items-center justify-center text-xs text-slate-500">
                  No video stream URL attached
                </div>
              )}
              <div className="text-xs text-slate-600 space-y-1">
                <div className="font-bold text-navy-900">{previewReel.caption}</div>
                <div>
                  Associated: {previewReel.businessName} &bull; Views: {previewReel.views} &bull; Likes: {previewReel.likes}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // D5. EVENTS MANAGEMENT
  if (activeModule === 'events') {
    const cols: DataColumn<any>[] = [
      {
        key: 'title',
        label: 'Event Title',
        sortable: true,
        sortValue: (r) => r.title,
        render: (r) => (
          <div>
            <div className="font-bold text-navy-900">{r.title}</div>
            <div className="text-[11px] text-slate-500">{r.category}</div>
          </div>
        ),
      },
      {
        key: 'venue',
        label: 'Location',
        render: (r) => (
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-brand-500" />
            {r.venue}, {r.city}
          </span>
        ),
      },
      {
        key: 'dates',
        label: 'Schedule',
        render: (r) => (
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            {new Date(r.startDate).toLocaleDateString()}
          </span>
        ),
      },
      {
        key: 'engagement',
        label: 'Engagement',
        render: (r) => <span>{r.engagementCount} visits</span>,
      },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      {
        key: 'actions',
        label: 'Actions',
        render: (r) => (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onRunAction('toggle_event_status', r.id, {
                  status: r.status === 'published' ? 'draft' : 'published',
                })
              }
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-navy-900 text-[11px] font-semibold cursor-pointer"
            >
              {r.status === 'published' ? 'Unpublish' : 'Publish'}
            </button>
            <button
              type="button"
              onClick={() =>
                onRunAction(
                  'delete_event',
                  r.id,
                  {},
                  {
                    title: 'Delete Local Event?',
                    description: `Remove "${r.title}" permanently from Needora Events.`,
                    destructive: true,
                  }
                )
              }
              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ),
      },
    ];

    return (
      <div className="space-y-6">
        {/* Create Event Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <h3 className="font-display text-base font-bold text-navy-900">
            Create Local Event (&ldquo;One Event &ndash; Get All Access&rdquo;)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <input
              type="text"
              placeholder="Event Title *"
              value={newEventForm.title}
              onChange={(e) => setNewEventForm({ ...newEventForm, title: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-500"
            />
            <input
              type="text"
              placeholder="Category (e.g. Food & Music)"
              value={newEventForm.category}
              onChange={(e) => setNewEventForm({ ...newEventForm, category: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-500"
            />
            <input
              type="text"
              placeholder="Venue *"
              value={newEventForm.venue}
              onChange={(e) => setNewEventForm({ ...newEventForm, venue: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-500"
            />
            <input
              type="text"
              placeholder="City (e.g. Nidamanuru)"
              value={newEventForm.city}
              onChange={(e) => setNewEventForm({ ...newEventForm, city: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-500"
            />
            <input
              type="datetime-local"
              value={newEventForm.startDate}
              onChange={(e) => setNewEventForm({ ...newEventForm, startDate: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-500"
            />
            <input
              type="datetime-local"
              value={newEventForm.endDate}
              onChange={(e) => setNewEventForm({ ...newEventForm, endDate: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-500"
            />
            <input
              type="text"
              placeholder="Offer Tag (e.g. Free All-Access)"
              value={newEventForm.offerTag}
              onChange={(e) => setNewEventForm({ ...newEventForm, offerTag: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-500"
            />
            <button
              type="button"
              onClick={() => {
                onRunAction('create_event', undefined, { ...newEventForm, status: 'published' });
                setNewEventForm({
                  title: '',
                  category: 'Food & Music',
                  venue: '',
                  city: 'Nidamanuru',
                  offerTag: '',
                  bannerUrl: '',
                  startDate: '',
                  endDate: '',
                  description: '',
                });
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Publish Event</span>
            </button>
          </div>
        </div>

        <ReusableDataTable
          title="Published & Draft Local Events"
          subtitle="Manage event schedules, cities, banners, and All-Access pass engagement."
          rows={data?.events || []}
          columns={cols}
          loading={loading}
          dbConnected={data?.dbConnected}
          filterOptions={[
            { label: 'Published', value: 'published' },
            { label: 'Draft', value: 'draft' },
          ]}
          getFilterValue={(r) => r.status}
          getSearchText={(r) => `${r.title} ${r.venue} ${r.city} ${r.category}`}
        />
      </div>
    );
  }

  if (activeModule !== 'offers') return null;

  // D6. OFFERS & PROMOTIONS
  const offerCols: DataColumn<any>[] = [
    { key: 'title', label: 'Promotion Title', render: (r) => <span className="font-bold">{r.title}</span> },
    { key: 'businessName', label: 'Retailer / Partner', render: (r) => <span>{r.businessName}</span> },
    { key: 'discountTag', label: 'Discount Tag', render: (r) => <span>{r.discountTag || '—'}</span> },
    { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.publicationStatus} /> },
  ];

  return (
    <ReusableDataTable
      title="Offers & Promotions"
      subtitle="Oversee active merchant discounts and promotional campaigns across Needora."
      rows={data?.offers || []}
      columns={offerCols}
      loading={loading}
      dbConnected={data?.dbConnected}
      getSearchText={(r) => `${r.title} ${r.businessName} ${r.discountTag}`}
    />
  );
}
