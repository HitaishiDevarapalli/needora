'use client';

import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  Users,
  Store,
  Wrench,
  Building2,
  Package,
  Clapperboard,
  Calendar,
  Clock,
  Eye,
  CheckCircle2,
  XCircle,
  Trash2,
  MapPin,
  ShieldCheck,
  Database,
} from 'lucide-react';
import {
  KpiStatCard,
  ReusableDataTable,
  StatusBadge,
  DataColumn,
} from '@/components/admin/AdminUiPrimitives';
import { AdminModuleId } from '@/lib/admin/rbac';

interface OverviewAndUsersProps {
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

export default function OverviewAndUsersModules({
  activeModule,
  data,
  loading,
  onSelectModule,
  onRunAction,
}: OverviewAndUsersProps) {
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);

  const kpis = data?.kpis || {
    totalCustomers: 0,
    totalRetailers: 0,
    totalServiceProviders: 0,
    totalShops: 0,
    totalProducts: 0,
    totalReels: 0,
    totalEvents: 0,
    pendingApprovals: 0,
  };

  if (activeModule === 'overview') {
    const growthSeries = data?.growthSeries || [];
    const popularCats = data?.popularServiceCategories || [];

    return (
      <div className="space-y-6">
        {!data?.dbConnected && (
          <div className="rounded-2xl bg-brand-50/70 border border-brand-200 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-brand-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-bold text-navy-900">
                  Live Database Connection Pending
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  All counters, charts, and moderation queues below read directly from PostgreSQL / Supabase (zero hardcoded demo metrics). Add <code className="bg-white px-1.5 py-0.5 rounded border text-[11px]">DATABASE_URL</code> and run migrations to populate live data.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 8 Backend-Connected KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiStatCard
            label="Total Customers"
            value={kpis.totalCustomers}
            sublabel="Registered accounts"
            icon={Users}
            tone="navy"
            onClick={() => onSelectModule('customers')}
          />
          <KpiStatCard
            label="Total Retailer Partners"
            value={kpis.totalRetailers}
            sublabel="Verified & onboarding shops"
            icon={Store}
            tone="orange"
            onClick={() => onSelectModule('retailers')}
          />
          <KpiStatCard
            label="Total Service Providers"
            value={kpis.totalServiceProviders}
            sublabel="Skilled experts listed"
            icon={Wrench}
            tone="sky"
            onClick={() => onSelectModule('providers')}
          />
          <KpiStatCard
            label="Total Shops"
            value={kpis.totalShops}
            sublabel="Active business listings"
            icon={Building2}
            tone="emerald"
            onClick={() => onSelectModule('shops')}
          />
          <KpiStatCard
            label="Total Products"
            value={kpis.totalProducts}
            sublabel="Store inventory catalog"
            icon={Package}
            tone="navy"
            onClick={() => onSelectModule('products')}
          />
          <KpiStatCard
            label="Total Reels"
            value={kpis.totalReels}
            sublabel="Shop, Product & Service videos"
            icon={Clapperboard}
            tone="orange"
            onClick={() => onSelectModule('reels-all')}
          />
          <KpiStatCard
            label="Total Events"
            value={kpis.totalEvents}
            sublabel="All-Access local events"
            icon={Calendar}
            tone="sky"
            onClick={() => onSelectModule('events')}
          />
          <KpiStatCard
            label="Pending Approvals"
            value={kpis.pendingApprovals}
            sublabel="KYC, listings & reel reviews"
            icon={Clock}
            tone="orange"
            onClick={() => onSelectModule('kyc')}
          />
        </div>

        {data?.visitorAnalytics && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                ['Total visitors', data.visitorAnalytics.totalVisitors],
                ["Today's visitors", data.visitorAnalytics.todayVisitors],
                ['Unique visitors', data.visitorAnalytics.uniqueVisitors],
                ['Currently active', data.visitorAnalytics.activeVisitors],
                ['Page views', data.visitorAnalytics.pageViews],
                ['Weekly visitors', data.visitorAnalytics.weeklyVisitors],
                ['Monthly visitors', data.visitorAnalytics.monthlyVisitors],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-2xl border border-[#EEE9E3] bg-white p-4">
                  <p className="text-[11px] font-semibold text-[#77716B]">{label}</p>
                  <p className="mt-1 text-2xl font-bold text-[#292929]">{Number(value).toLocaleString()}</p>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-8 rounded-2xl border border-[#EEE9E3] bg-white p-5">
                <h3 className="text-base font-bold text-[#292929]">Visitor trend</h3>
                <p className="mb-4 mt-1 text-xs text-[#77716B]">Daily unique visitors and page views</p>
                {data.visitorAnalytics.daily?.length ? (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data.visitorAnalytics.daily}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#EEE9E3" />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#77716B' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#77716B' }} allowDecimals={false} />
                        <Tooltip />
                        <Area type="monotone" dataKey="visitors" name="Unique visitors" stroke="#514237" fill="#E9DED3" strokeWidth={2} />
                        <Area type="monotone" dataKey="views" name="Page views" stroke="#77716B" fill="#F5F0EA" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[#EEE9E3] text-xs text-[#77716B]">
                    No accepted analytics visits recorded yet.
                  </div>
                )}
              </div>
              <div className="lg:col-span-4 rounded-2xl border border-[#EEE9E3] bg-white p-5">
                <h3 className="text-base font-bold text-[#292929]">Most visited pages</h3>
                <div className="mt-4 space-y-3">
                  {(data.visitorAnalytics.topPages || []).map((item: { path: string; views: number }) => (
                    <div key={item.path} className="flex items-center justify-between gap-3 border-b border-[#EEE9E3] pb-2 text-xs">
                      <span className="truncate text-[#77716B]">{item.path}</span>
                      <strong className="text-[#292929]">{item.views}</strong>
                    </div>
                  ))}
                  {!(data.visitorAnalytics.topPages || []).length && (
                    <p className="text-xs text-[#77716B]">No page visits yet.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Analytics Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <div className="mb-4">
              <h3 className="font-display text-base font-bold text-navy-900">
                Customer, Retailer &amp; Service Provider Growth
              </h3>
              <p className="text-xs text-slate-500">
                Monthly account registration trends from live database timestamps
              </p>
            </div>
            {growthSeries.length === 0 ? (
              <div className="h-60 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                No growth time-series records in database yet.
              </div>
            ) : (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={growthSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6DCD0" />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6E5A47' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#6E5A47' }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="customers"
                      name="Customers"
                      stroke="#584632"
                      fill="#DCE4F2"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="retailers"
                      name="Retailers"
                      stroke="#C8792C"
                      fill="#FAF0D7"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="providers"
                      name="Service Providers"
                      stroke="#584632"
                      fill="#EFE3D6"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#584632]/16 p-5 shadow-xs">
            <div className="mb-4">
              <h3 className="font-display text-base font-bold text-[#584632]">
                Popular Service Categories
              </h3>
              <p className="text-xs text-[#6E5A47]">Enquiries &amp; businesses per category</p>
            </div>
            {popularCats.length === 0 ? (
              <div className="h-60 flex items-center justify-center text-xs text-[#7c6658] border border-dashed border-[#584632]/20 rounded-xl">
                No category engagement data recorded yet.
              </div>
            ) : (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={popularCats}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6DCD0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6E5A47' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#6E5A47' }} />
                    <Tooltip />
                    <Bar dataKey="enquiries" name="Enquiries" fill="#C8792C" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="businesses" name="Businesses" fill="#584632" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>

        {/* Pending Approvals + Recent Activities + Top Views + Reports */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Pending Approval Requests */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-bold text-navy-900">
                Pending Approval Requests
              </h3>
              <button
                type="button"
                onClick={() => onSelectModule('kyc')}
                className="text-xs font-semibold text-brand-600 hover:underline cursor-pointer"
              >
                Open KYC Queue &rarr;
              </button>
            </div>
            {(data?.pendingApprovalsList || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                All approval queues are currently clear.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.pendingApprovalsList.slice(0, 5).map((item: any) => (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-navy-900">{item.title}</div>
                      <div className="text-[11px] text-slate-500">{item.type}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectModule(item.module as AdminModuleId)}
                      className="px-3 py-1 rounded-lg bg-brand-50 text-brand-700 text-[11px] font-semibold hover:bg-brand-100 cursor-pointer"
                    >
                      Review
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Registrations */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-bold text-navy-900">
                Recent Registrations
              </h3>
              <button
                type="button"
                onClick={() => onSelectModule('customers')}
                className="text-xs font-semibold text-brand-600 hover:underline cursor-pointer"
              >
                View Users &rarr;
              </button>
            </div>
            {(data?.recentRegistrations || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No recent user registrations found.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.recentRegistrations.slice(0, 5).map((u: any) => (
                  <div key={u.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-navy-900">{u.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {u.email} &bull; {u.role}
                      </div>
                    </div>
                    <StatusBadge status={u.status} />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Most Viewed Shops & Products */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <h3 className="font-display text-base font-bold text-navy-900 mb-4">
              Most Viewed Shops &amp; Products
            </h3>
            {(data?.topViewedShops || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No business profile analytics recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.topViewedShops.map((shop: any) => (
                  <div key={shop.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-navy-900">{shop.name}</div>
                      <div className="text-[11px] text-slate-500">{shop.category}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-navy-900">{shop.views} views</div>
                      <div className="text-[11px] text-emerald-600">{shop.enquiries} enquiries</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Reports & Platform Activity */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-bold text-navy-900">
                Recent Reports &amp; Platform Activities
              </h3>
              <button
                type="button"
                onClick={() => onSelectModule('logs')}
                className="text-xs font-semibold text-brand-600 hover:underline cursor-pointer"
              >
                Full Audit Log &rarr;
              </button>
            </div>
            {(data?.recentActivities || []).length === 0 && (data?.reports || []).length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No recent reports or admin activity events logged yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {(data?.recentActivities || []).slice(0, 5).map((act: any) => (
                  <div key={act.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-navy-900">{act.action}</span>{' '}
                      <span className="text-slate-500">on {act.entityType}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">{act.actor}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // B1. CUSTOMERS MODULE
  if (activeModule === 'customers') {
    const columns: DataColumn<any>[] = [
      {
        key: 'name',
        label: 'Customer',
        sortable: true,
        sortValue: (r) => r.name,
        render: (r) => (
          <div>
            <div className="font-bold text-navy-900">{r.name}</div>
            <div className="text-[11px] text-slate-500">{r.email}</div>
          </div>
        ),
      },
      {
        key: 'phone',
        label: 'Mobile',
        render: (r) => <span>{r.phone}</span>,
      },
      {
        key: 'city',
        label: 'City / Lang',
        render: (r) => (
          <span>
            {r.city} &bull; {r.language}
          </span>
        ),
      },
      {
        key: 'activity',
        label: 'Activity',
        render: (r) => (
          <span>
            {r.enquiriesCount} enquiries &bull; {r.savedCount} saved
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        sortable: true,
        sortValue: (r) => r.status,
        render: (r) => <StatusBadge status={r.status} />,
      },
      {
        key: 'actions',
        label: 'Actions',
        render: (r) => (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedRecord(r)}
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-navy-900 cursor-pointer"
              title="Inspect profile & activity"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onRunAction(
                  'toggle_user_status',
                  r.id,
                  { status: r.status === 'active' ? 'suspended' : 'active' },
                  {
                    title: `${r.status === 'active' ? 'Deactivate' : 'Activate'} Customer Account?`,
                    description: `Update account status for ${r.name} (${r.email}).`,
                    destructive: r.status === 'active',
                  }
                )
              }
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                r.status === 'active'
                  ? 'bg-brand-50 text-brand-700 hover:bg-brand-100'
                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              }`}
            >
              {r.status === 'active' ? 'Deactivate' : 'Activate'}
            </button>
            <button
              type="button"
              onClick={() =>
                onRunAction(
                  'delete_user',
                  r.id,
                  {},
                  {
                    title: 'Delete Customer Account?',
                    description: `Permanently process account deletion request for ${r.name}. This cannot be undone.`,
                    destructive: true,
                  }
                )
              }
              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
              title="Process account deletion"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ),
      },
    ];

    return (
      <div className="space-y-4">
        <ReusableDataTable
          title="Customer Management"
          subtitle="Search by customer name or mobile, inspect activity, suspend or process deletion requests."
          rows={data?.customers || []}
          columns={columns}
          loading={loading}
          dbConnected={data?.dbConnected}
          searchPlaceholder="Search name or mobile..."
          filterOptions={[
            { label: 'Active', value: 'active' },
            { label: 'Suspended', value: 'suspended' },
            { label: 'Pending', value: 'pending' },
          ]}
          getFilterValue={(r) => r.status}
          getSearchText={(r) => `${r.name} ${r.email} ${r.phone} ${r.city}`}
        />

        {selectedRecord && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex items-center justify-between">
            <div className="space-y-1 text-xs">
              <div className="font-bold text-sm text-navy-900">
                Customer Profile: {selectedRecord.name}
              </div>
              <div className="text-slate-600">
                Mobile: {selectedRecord.phone} &bull; City: {selectedRecord.city} &bull; Language: {selectedRecord.language}
              </div>
              <div className="text-slate-500">
                Enquiries Sent: {selectedRecord.enquiriesCount} &bull; Saved Shops/Reels: {selectedRecord.savedCount}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedRecord(null)}
              className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        )}
      </div>
    );
  }

  // B2. RETAILER PARTNERS MODULE
  if (activeModule === 'retailers') {
    const columns: DataColumn<any>[] = [
      {
        key: 'businessName',
        label: 'Retailer / Store',
        sortable: true,
        sortValue: (r) => r.businessName,
        render: (r) => (
          <div>
            <div className="font-bold text-navy-900">{r.businessName}</div>
            <div className="text-[11px] text-slate-500">
              Owner: {r.ownerName} &bull; GSTIN: {r.gstin}
            </div>
          </div>
        ),
      },
      { key: 'category', label: 'Category', render: (r) => <span>{r.category}</span> },
      { key: 'city', label: 'City', render: (r) => <span>{r.city}</span> },
      {
        key: 'products',
        label: 'Products / Leads',
        render: (r) => (
          <span>
            {r.productsCount} items &bull; {r.enquiriesCount} enquiries
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        render: (r) => (
          <div className="flex items-center gap-1.5">
            <StatusBadge status={r.status} />
            {r.verified && <ShieldCheck className="w-4 h-4 text-emerald-600" />}
          </div>
        ),
      },
      {
        key: 'actions',
        label: 'Moderation',
        render: (r) => (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onRunAction('toggle_business_verify', r.id, { verified: !r.verified })
              }
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                r.verified
                  ? 'bg-slate-100 text-navy-800 hover:bg-slate-200'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              {r.verified ? 'Revoke Verify' : 'Approve & Verify'}
            </button>
            <button
              type="button"
              onClick={() =>
                onRunAction(
                  'update_business_status',
                  r.id,
                  { status: r.status === 'suspended' ? 'active' : 'suspended' },
                  {
                    title: 'Update Retailer Account Status',
                    description: `Change status for retailer "${r.businessName}".`,
                    destructive: r.status !== 'suspended',
                  }
                )
              }
              className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 text-[11px] font-semibold cursor-pointer"
            >
              {r.status === 'suspended' ? 'Reinstate' : 'Suspend'}
            </button>
          </div>
        ),
      },
    ];

    return (
      <ReusableDataTable
        title="Retailer Partner Management"
        subtitle="Review retailer registrations, KYC/GSTIN details, verified status, and product authorizations."
        rows={data?.retailers || []}
        columns={columns}
        loading={loading}
        dbConnected={data?.dbConnected}
        searchPlaceholder="Search shop, owner, GSTIN..."
        filterOptions={[
          { label: 'Active', value: 'active' },
          { label: 'Pending', value: 'pending' },
          { label: 'Suspended', value: 'suspended' },
        ]}
        getFilterValue={(r) => r.status}
        getSearchText={(r) => `${r.businessName} ${r.ownerName} ${r.gstin} ${r.city}`}
      />
    );
  }

  // B3. SERVICE PROVIDERS MODULE
  const providerCols: DataColumn<any>[] = [
    {
      key: 'providerName',
      label: 'Service Expert',
      sortable: true,
      sortValue: (r) => r.providerName,
      render: (r) => (
        <div>
          <div className="font-bold text-navy-900">{r.providerName}</div>
          <div className="text-[11px] text-slate-500">
            {r.serviceName} &bull; {r.businessName}
          </div>
        </div>
      ),
    },
    {
      key: 'location',
      label: 'Location',
      render: (r) => (
        <span className="inline-flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-brand-500" />
          {r.locality}, {r.city}
        </span>
      ),
    },
    {
      key: 'metrics',
      label: 'Feedback & Matches',
      render: (r) => (
        <span>
          {r.reviewsCount} reviews &bull; {r.enquiriesCount} enquiries
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Availability',
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              onRunAction('update_provider_status', r.id, {
                serviceStatus: r.status === 'active' ? 'suspended' : 'active',
              })
            }
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
              r.status === 'active'
                ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
          >
            {r.status === 'active' ? (
              <>
                <XCircle className="w-3.5 h-3.5" /> Suspend
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" /> Approve
              </>
            )}
          </button>
        </div>
      ),
    },
  ];

  if (activeModule !== 'providers') return null;

  return (
    <ReusableDataTable
      title="Service Provider Management"
      subtitle="Verify service provider skills, service areas, live availability, and feedback."
      rows={data?.providers || []}
      columns={providerCols}
      loading={loading}
      dbConnected={data?.dbConnected}
      searchPlaceholder="Search provider, skill, locality..."
      filterOptions={[
        { label: 'Active', value: 'active' },
        { label: 'Pending', value: 'pending' },
        { label: 'Suspended', value: 'suspended' },
      ]}
      getFilterValue={(r) => r.status}
      getSearchText={(r) => `${r.providerName} ${r.serviceName} ${r.city} ${r.locality}`}
    />
  );
}
