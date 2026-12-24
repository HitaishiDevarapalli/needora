'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  Globe,
  ShieldCheck,
  Bell,
  FileText,
  Lock,
  CheckCircle2,
  XCircle,
  Send,
  X,
  UserCog,
} from 'lucide-react';
import {
  KpiStatCard,
  ReusableDataTable,
  StatusBadge,
  DataColumn,
} from '@/components/admin/AdminUiPrimitives';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
import {
  ADMIN_ROLE_DESCRIPTIONS,
  ADMIN_ROLE_LABELS,
  AdminModuleId,
  AdminRoleKey,
  canAccessModule,
} from '@/lib/admin/rbac';

interface OperationsAndSecurityProps {
  activeModule: AdminModuleId;
  data: any;
  loading: boolean;
  adminSession: {
    userId: string;
    name: string;
    email: string;
    role: AdminRoleKey;
  };
  onRunAction: (
    action: string,
    targetId: string | undefined,
    payload: Record<string, unknown>,
    confirmOpts?: { title: string; description: string; destructive?: boolean }
  ) => void;
}

export default function OperationsAndSecurityModules({
  activeModule,
  data,
  loading,
  adminSession,
  onRunAction,
}: OperationsAndSecurityProps) {
  const [notifForm, setNotifForm] = useState({
    title: '',
    message: '',
    notificationType: 'admin_broadcast',
  });
  const [kycPreviewDoc, setKycPreviewDoc] = useState<any | null>(null);
  const [kycRejectNotes, setKycRejectNotes] = useState('');
  const [doraLangs, setDoraLangs] = useState<string[]>(['English', 'Telugu', 'Hindi']);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [selectedConversation, setSelectedConversation] = useState<any | null>(null);

  const renderKycModal = () =>
    kycPreviewDoc ? (
      <div className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-navy-900 text-base flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600" /> KYC Document Inspection
            </h3>
            <button
              type="button"
              onClick={() => setKycPreviewDoc(null)}
              className="p-1 text-slate-400 hover:text-navy-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="text-xs space-y-1.5 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
            <div><strong>Business / Partner:</strong> {kycPreviewDoc.businessName || kycPreviewDoc.providerName}</div>
            <div><strong>Document Type:</strong> {kycPreviewDoc.documentType || 'Partner KYC Document'}</div>
            {kycPreviewDoc.gstin && <div><strong>GSTIN:</strong> {kycPreviewDoc.gstin}</div>}
            <div className="pt-1">
              {kycPreviewDoc.fileUrl ? (
                <a
                  href={kycPreviewDoc.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-navy-800"
                >
                  <FileText className="w-3.5 h-3.5" /> Open Uploaded KYC Document &rarr;
                </a>
              ) : (
                <span className="text-blue-600 font-semibold">No KYC document uploaded yet.</span>
              )}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-navy-900 mb-1">
              Review Notes / Rejection Reason
            </label>
            <textarea
              rows={2}
              value={kycRejectNotes}
              onChange={(e) => setKycRejectNotes(e.target.value)}
              placeholder="Enter approval remarks or clear rejection reason..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-brand-500"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                onRunAction(
                  'moderate_kyc',
                  kycPreviewDoc.id,
                  {
                    reviewStatus: 'rejected',
                    reviewNotes: kycRejectNotes || 'Document unclear or invalid.',
                  },
                  {
                    title: 'Reject Partner KYC?',
                    description: `Reject KYC verification for "${kycPreviewDoc.businessName || kycPreviewDoc.providerName}"? The partner will be asked to re-upload documents.`,
                    destructive: true,
                  }
                );
                setKycPreviewDoc(null);
              }}
              className="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold cursor-pointer"
            >
              Reject KYC
            </button>
            <button
              type="button"
              disabled={!kycPreviewDoc.fileUrl}
              onClick={() => {
                onRunAction(
                  'moderate_kyc',
                  kycPreviewDoc.id,
                  {
                    reviewStatus: 'verified',
                    reviewNotes: kycRejectNotes || 'Verified successfully.',
                  },
                  {
                    title: 'Approve & Verify Partner KYC?',
                    description: `Confirm approving "${kycPreviewDoc.businessName || kycPreviewDoc.providerName}" and unlocking their partner dashboard.`,
                  }
                );
                setKycPreviewDoc(null);
              }}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-45"
            >
              Approve &amp; Verify
            </button>
          </div>
        </div>
      </div>
    ) : null;

  if (!canAccessModule(adminSession.role, activeModule)) {
    return (
      <div className="bg-white rounded-2xl border border-blue-200 p-10 text-center space-y-3 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="font-display text-lg font-bold text-navy-900">Restricted Access</h2>
        <p className="text-xs text-slate-600 max-w-md mx-auto">
          Your active role (<strong>{ADMIN_ROLE_LABELS[adminSession.role]}</strong>) does not hold permission to view or modify this module.
        </p>
      </div>
    );
  }

  // E1 & E2. DORA AI MANAGEMENT & CONVERSATION / SEARCH MONITORING
  if (activeModule === 'dora-ai' || activeModule === 'ai-monitoring') {
    const aiStats = data?.aiStats || {
      totalConversations: 0,
      totalSearches: 0,
      failedSearchesCount: 0,
    };

    const convoCols: DataColumn<any>[] = [
      {
        key: 'user',
        label: 'Privacy Masked User',
        render: (r) => <span className="font-semibold text-navy-900">{r.userLabel}</span>,
      },
      {
        key: 'lastMessage',
        label: 'Latest Prompt / Summary',
        render: (r) => <span className="line-clamp-1 max-w-sm">{r.lastMessage}</span>,
      },
      {
        key: 'toolsUsed',
        label: 'AI Tools Invoked',
        render: (r) => (
          <span className="text-[11px] text-slate-600">
            {(r.toolsUsed || []).length > 0 ? r.toolsUsed.join(', ') : 'Direct answer'}
          </span>
        ),
      },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    ];

    const queryCols: DataColumn<any>[] = [
      { key: 'query', label: 'Search Query', render: (r) => <span className="font-bold">{r.query}</span> },
      { key: 'location', label: 'Location', render: (r) => <span>{r.location}</span> },
      {
        key: 'createdAt',
        label: 'Timestamp',
        render: (r) => <span>{new Date(r.createdAt).toLocaleString()}</span>,
      },
    ];

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KpiStatCard
            label="AI Conversations Logged"
            value={aiStats.totalConversations}
            sublabel="PII masked in monitoring view"
            icon={Sparkles}
            tone="sky"
          />
          <KpiStatCard
            label="Total AI / Search Queries"
            value={aiStats.totalSearches}
            sublabel="Customer search intents"
            icon={Globe}
            tone="navy"
          />
          <KpiStatCard
            label="Failed Tool / Query Events"
            value={aiStats.failedSearchesCount}
            sublabel="Requires prompt or index tuning"
            icon={XCircle}
            tone="orange"
          />
        </div>

        {/* Dora AI Language & Safe Server Configuration */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-navy-900">
                Dora AI Configuration &amp; Supported Languages
              </h3>
              <p className="text-xs text-slate-500">
                API keys and LLM secrets remain strictly server-side (never exposed in client JS).
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onRunAction('update_platform_settings', undefined, {
                  key: 'dora_ai_languages',
                  value: { languages: doraLangs },
                  description: 'Supported Dora AI assistant languages',
                })
              }
              className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-brand-600 text-white text-xs font-semibold cursor-pointer self-start sm:self-auto"
            >
              Save AI Settings
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {['English', 'Telugu', 'Hindi', 'Tamil', 'Kannada', 'Marathi'].map((lang) => {
              const active = doraLangs.includes(lang);
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() =>
                    setDoraLangs((prev) =>
                      prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]
                    )
                  }
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                    active
                      ? 'bg-brand-500 text-white'
                      : 'bg-slate-100 text-navy-800 hover:bg-slate-200'
                  }`}
                >
                  {lang}
                </button>
              );
            })}
          </div>
        </div>

        <ReusableDataTable
          title="AI Conversation Monitoring (Privacy Controlled)"
          subtitle="Anonymized Dora AI conversation summaries and tool execution health."
          rows={data?.aiConversations || []}
          columns={convoCols}
          loading={loading}
          dbConnected={data?.dbConnected}
          getSearchText={(r) => `${r.userLabel} ${r.lastMessage}`}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-1 rounded-2xl border border-[#BFD0CB] bg-white p-4">
            <h3 className="text-sm font-bold text-[#2C4643]">Conversations</h3>
            <div className="mt-3 max-h-96 space-y-2 overflow-y-auto">
              {(data?.aiConversations || []).map((conversation: any) => (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => setSelectedConversation(conversation)}
                  className={`w-full rounded-xl border px-3 py-3 text-left transition ${
                    selectedConversation?.id === conversation.id
                      ? 'border-[#062B2A] bg-[#F5F8F6]'
                      : 'border-[#BFD0CB] bg-white hover:bg-[#F5F8F6]'
                  }`}
                >
                  <p className="text-xs font-bold text-[#2C4643]">{conversation.title || 'Conversation'}</p>
                  <p className="mt-1 line-clamp-2 text-[11px] text-[#546C68]">{conversation.lastMessage || 'No messages yet'}</p>
                  <p className="mt-1 text-[10px] text-[#546C68]">{conversation.userLabel} · {conversation.messageCount || 0} messages</p>
                </button>
              ))}
              {!(data?.aiConversations || []).length && (
                <p className="text-xs text-[#546C68]">No Dora AI conversations found.</p>
              )}
            </div>
          </div>
          <div className="lg:col-span-2 rounded-2xl border border-[#BFD0CB] bg-white p-4">
            <h3 className="text-sm font-bold text-[#2C4643]">Selected conversation</h3>
            {selectedConversation ? (
              <div className="mt-3 max-h-[480px] space-y-3 overflow-y-auto">
                {(selectedConversation.messages || []).map((message: any) => (
                  <article key={message.id} className="rounded-xl border border-[#BFD0CB] bg-[#F5F8F6]/50 px-3 py-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <strong className="text-xs text-[#2C4643]">{message.sender}</strong>
                      <time className="text-[10px] text-[#546C68]">
                        {message.createdAt ? new Date(message.createdAt).toLocaleString() : ''}
                      </time>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-[#062B2A]">{message.text}</p>
                  </article>
                ))}
                {!(selectedConversation.messages || []).length && (
                  <p className="text-xs text-[#546C68]">No message content is available for this conversation.</p>
                )}
              </div>
            ) : (
              <p className="mt-3 text-xs text-[#546C68]">Select a conversation to view privacy-masked message content.</p>
            )}
          </div>
        </div>

        <ReusableDataTable
          title="Customer Search Queries & Intents"
          rows={data?.searchQueries || []}
          columns={queryCols}
          loading={loading}
          dbConnected={data?.dbConnected}
          getSearchText={(r) => `${r.query} ${r.location}`}
        />
      </div>
    );
  }

  // E3. PROVIDER MATCHING MODULE
  if (activeModule === 'matching') {
    const matchCols: DataColumn<any>[] = [
      {
        key: 'customer',
        label: 'Customer Requirement',
        render: (r) => (
          <div>
            <div className="font-bold text-navy-900">{r.customerName}</div>
            <div className="text-[11px] text-slate-500 line-clamp-1">{r.requirement}</div>
          </div>
        ),
      },
      {
        key: 'location',
        label: 'Category & Location',
        render: (r) => (
          <div>
            <div className="font-medium text-navy-800 capitalize">{r.categorySlug}</div>
            <div className="text-[11px] text-slate-500">
              {r.locality || 'Area'}, {r.city}
            </div>
          </div>
        ),
      },
      {
        key: 'provider',
        label: 'Matched Provider',
        render: (r) => (
          <div>
            <div className="font-semibold text-navy-900">
              {r.matchedProviderName || 'Unassigned'}
            </div>
            {r.distanceKm !== null && r.distanceKm !== undefined && (
              <div className="text-[11px] text-slate-500">
                {r.distanceKm} km &bull; {r.availabilityStatus}
              </div>
            )}
          </div>
        ),
      },
      {
        key: 'status',
        label: 'Match Status',
        render: (r) => (
          <div className="space-y-1">
            <StatusBadge status={r.matchStatus} />
            {r.failureReason && (
              <div className="text-[10px] text-blue-600">{r.failureReason}</div>
            )}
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
              onClick={() => onRunAction('update_match', r.id, { matchStatus: 'matched' })}
              className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-[11px] font-semibold cursor-pointer"
            >
              Confirm Match
            </button>
            <button
              type="button"
              onClick={() =>
                onRunAction('update_match', r.id, {
                  matchStatus: 'failed',
                  failureReason: 'No provider slot available in locality',
                })
              }
              className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 text-[11px] font-semibold cursor-pointer"
            >
              Mark Failed
            </button>
          </div>
        ),
      },
    ];

    return (
      <ReusableDataTable
        title="Provider Matching Engine"
        subtitle="Track location-based customer requirements matched to skilled, available service professionals."
        rows={data?.matches || []}
        columns={matchCols}
        loading={loading}
        dbConnected={data?.dbConnected}
        filterOptions={[
          { label: 'Pending', value: 'pending' },
          { label: 'Matched', value: 'matched' },
          { label: 'Accepted', value: 'accepted' },
          { label: 'Failed', value: 'failed' },
        ]}
        getFilterValue={(r) => r.matchStatus}
        getSearchText={(r) => `${r.customerName} ${r.requirement} ${r.city} ${r.matchedProviderName || ''}`}
      />
    );
  }

  // E4. SERVICE AGREEMENTS MODULE
  if (activeModule === 'agreements') {
    const cols: DataColumn<any>[] = [
      {
        key: 'serviceTitle',
        label: 'Service Agreement',
        render: (r) => (
          <div>
            <div className="font-bold text-navy-900">{r.serviceTitle}</div>
            <div className="text-[11px] text-slate-500 line-clamp-1">{r.scopeSummary}</div>
          </div>
        ),
      },
      {
        key: 'parties',
        label: 'Customer & Provider',
        render: (r) => (
          <div>
            <div className="font-medium text-navy-900">Customer: {r.customerName}</div>
            <div className="text-[11px] text-slate-500">Provider: {r.providerName}</div>
          </div>
        ),
      },
      {
        key: 'signatures',
        label: 'Confirmations',
        render: (r) => (
          <div className="text-[11px]">
            Customer: {r.customerSigned ? 'Signed' : 'Pending'} &bull; Provider:{' '}
            {r.providerSigned ? 'Signed' : 'Pending'}
          </div>
        ),
      },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.agreementStatus} /> },
      {
        key: 'actions',
        label: 'Actions',
        render: (r) => (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onRunAction('update_agreement', r.id, { agreementStatus: 'confirmed' })
              }
              className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-semibold cursor-pointer"
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() =>
                onRunAction('update_agreement', r.id, { agreementStatus: 'cancelled' })
              }
              className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-600 text-[11px] font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ),
      },
    ];

    return (
      <ReusableDataTable
        title="Service Agreements"
        subtitle="Audit bilateral customer-provider service scope confirmations (zero middleman checkout/escrow)."
        rows={data?.agreements || []}
        columns={cols}
        loading={loading}
        dbConnected={data?.dbConnected}
        getSearchText={(r) => `${r.serviceTitle} ${r.customerName} ${r.providerName}`}
      />
    );
  }

  // F0. ALL ORDERS, CUSTOMER ENQUIRIES & PARTNER APPLICATIONS
  if (activeModule === 'orders') {
    const cols: DataColumn<any>[] = [
      {
        key: 'orderNumber',
        label: 'Order #',
        render: (r) => (
          <div>
            <div className="font-bold text-navy-900">#{r.orderNumber}</div>
            <div className="text-[11px] text-slate-500">{r.shopName}</div>
          </div>
        ),
      },
      {
        key: 'customer',
        label: 'Customer',
        render: (r) => (
          <div>
            <div className="font-semibold text-navy-900">{r.customerName}</div>
            <div className="text-[11px] text-slate-500">
              {r.customerPhone} &bull; {r.city}
            </div>
          </div>
        ),
      },
      {
        key: 'amount',
        label: 'Items / Total',
        render: (r) => (
          <span className="font-bold text-navy-900">
            {r.itemsCount} item(s) &bull; ₹{Number(r.totalAmount).toLocaleString('en-IN')}
          </span>
        ),
      },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      {
        key: 'actions',
        label: 'Monitor Status',
        render: (r) => (
          <select
            value={r.status}
            onChange={(e) =>
              onRunAction('admin_update_order_status', r.id, { status: e.target.value })
            }
            className="px-2 py-1 rounded-lg border border-slate-200 text-[11px] bg-white cursor-pointer"
          >
            <option value="pending">Pending</option>
            <option value="accepted">Accepted</option>
            <option value="packed">Packed</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Cancelled</option>
          </select>
        ),
      },
    ];

    return (
      <ReusableDataTable
        title="All Orders & Fulfillment Monitoring"
        subtitle="Audit retailer product orders, quantities, delivery status history, and customer cancellation disputes."
        rows={data?.orders || []}
        columns={cols}
        loading={loading}
        dbConnected={data?.dbConnected}
        filterOptions={[
          { label: 'Pending', value: 'pending' },
          { label: 'Accepted', value: 'accepted' },
          { label: 'Delivered', value: 'delivered' },
          { label: 'Cancelled', value: 'cancelled' },
        ]}
        getFilterValue={(r) => r.status}
        getSearchText={(r) => `${r.orderNumber} ${r.customerName} ${r.shopName} ${r.city}`}
      />
    );
  }

  if (activeModule === 'retailer-applications') {
    const cols: DataColumn<any>[] = [
      {
        key: 'businessName',
        label: 'Applicant Shop',
        render: (r) => (
          <div>
            <div className="font-bold text-navy-900">{r.businessName}</div>
            <div className="text-[11px] text-slate-500">
              {r.ownerName} &bull; {r.ownerPhone}
            </div>
          </div>
        ),
      },
      {
        key: 'location',
        label: 'Address & Coordinates',
        render: (r) => (
          <div className="text-[11px]">
            <div>{r.address}, {r.city}</div>
            {r.latitude != null && (
              <div className="text-slate-400">
                GPS: {r.latitude.toFixed(4)}, {r.longitude?.toFixed(4)}
              </div>
            )}
          </div>
        ),
      },
      {
        key: 'status',
        label: 'KYC Document & Status',
        render: (r) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={r.status} />
            <StatusBadge status={r.kycStatus} />
            {r.documentUrl ? (
              <button
                type="button"
                onClick={() => {
                  setKycRejectNotes('');
                  setKycPreviewDoc({
                    id: r.id,
                    businessName: r.businessName,
                    documentType: r.documentType || 'Retailer KYC Document',
                    gstin: r.gstin,
                    fileUrl: r.documentUrl,
                    reviewStatus: r.kycStatus,
                  });
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-navy-900 text-[11px] font-semibold cursor-pointer"
              >
                <FileText className="w-3 h-3" /> View KYC
              </button>
            ) : (
              <span className="text-[10px] text-blue-700 font-semibold">No doc</span>
            )}
          </div>
        ),
      },
      {
        key: 'actions',
        label: 'Decision',
        render: (r) => (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onRunAction('toggle_business_verify', r.id, { verified: true })}
              className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-semibold cursor-pointer"
            >
              Approve &amp; Unlock
            </button>
            <button
              type="button"
              onClick={() =>
                onRunAction('reject_partner_application', r.id, {
                  reason: 'Incomplete shop KYC documentation',
                })
              }
              className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-semibold cursor-pointer"
            >
              Reject
            </button>
          </div>
        ),
      },
    ];

    return (
      <>
        <ReusableDataTable
          title="Retailer Partner Applications"
          subtitle="Approving grants Retailer Partner dashboard access and publishes the verified shop on the customer website."
          rows={data?.retailerApplications || []}
          columns={cols}
          loading={loading}
          dbConnected={data?.dbConnected}
          getSearchText={(r) => `${r.businessName} ${r.ownerName} ${r.city}`}
        />
        {renderKycModal()}
      </>
    );
  }

  if (activeModule === 'service-applications') {
    const cols: DataColumn<any>[] = [
      {
        key: 'providerName',
        label: 'Service Provider Practice',
        render: (r) => (
          <div>
            <div className="font-bold text-navy-900">{r.providerName}</div>
            <div className="text-[11px] text-slate-500">
              {r.contactPerson} &bull; {r.phone}
            </div>
          </div>
        ),
      },
      {
        key: 'location',
        label: 'Base Location',
        render: (r) => (
          <span>
            {r.address}, {r.city}
          </span>
        ),
      },
      {
        key: 'status',
        label: 'KYC & Status',
        render: (r) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={r.status} />
            {r.documentUrl ? (
              <button
                type="button"
                onClick={() => {
                  setKycRejectNotes('');
                  setKycPreviewDoc({
                    id: r.id,
                    businessName: r.providerName,
                    documentType: 'Service Provider KYC',
                    gstin: '',
                    fileUrl: r.documentUrl,
                    reviewStatus: r.status,
                  });
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-navy-900 text-[11px] font-semibold cursor-pointer"
              >
                <FileText className="w-3 h-3" /> View KYC
              </button>
            ) : (
              <span className="text-[10px] text-blue-700 font-semibold">No doc</span>
            )}
          </div>
        ),
      },
      {
        key: 'actions',
        label: 'Decision',
        render: (r) => (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onRunAction('toggle_business_verify', r.id, { verified: true })}
              className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-semibold cursor-pointer"
            >
              Approve &amp; Activate
            </button>
            <button
              type="button"
              onClick={() =>
                onRunAction('reject_partner_application', r.id, {
                  reason: 'Service verification criteria not met',
                })
              }
              className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-semibold cursor-pointer"
            >
              Reject
            </button>
          </div>
        ),
      },
    ];

    return (
      <>
        <ReusableDataTable
          title="Service Partner Applications"
          subtitle="Review skill applications separately from retailer KYC before enabling Service Partner Dashboards."
          rows={data?.serviceApplications || []}
          columns={cols}
          loading={loading}
          dbConnected={data?.dbConnected}
          getSearchText={(r) => `${r.providerName} ${r.contactPerson} ${r.city}`}
        />
        {renderKycModal()}
      </>
    );
  }

  if (activeModule === 'enquiries') {
    const cols: DataColumn<any>[] = [
      { key: 'enquiryRef', label: 'Ref', render: (r) => <span className="font-bold">{r.enquiryRef}</span> },
      { key: 'customerName', label: 'Customer', render: (r) => <span>{r.customerName} ({r.customerPhone})</span> },
      { key: 'businessName', label: 'Business / Partner', render: (r) => <span>{r.businessName}</span> },
      { key: 'requirement', label: 'Requirement', render: (r) => <span className="line-clamp-1">{r.requirement}</span> },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    ];
    return (
      <ReusableDataTable
        title="Customer Enquiries"
        subtitle="Monitor customer-to-partner service and store enquiries."
        rows={data?.enquiries || []}
        columns={cols}
        loading={loading}
        dbConnected={data?.dbConnected}
        getSearchText={(r) => `${r.enquiryRef} ${r.customerName} ${r.businessName} ${r.requirement}`}
      />
    );
  }

  // F1. LOCATIONS & OpenStreetMap
  if (activeModule === 'locations') {
    const cols: DataColumn<any>[] = [
      { key: 'city', label: 'City', sortable: true, sortValue: (r) => r.city, render: (r) => <span className="font-bold">{r.city}</span> },
      { key: 'locality', label: 'Locality / Neighborhood', render: (r) => <span>{r.locality}</span> },
      { key: 'listingCount', label: 'Active Branches', render: (r) => <span>{r.listingCount}</span> },
    ];
    return (
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
          <div>
            <h3 className="font-display text-base font-bold text-navy-900">
              Registered Shops &amp; Service Providers Map (OpenStreetMap)
            </h3>
            <p className="text-xs text-slate-500">
              Inspect geospatial pins submitted by partners and identify overlapping or suspicious addresses.
            </p>
          </div>
          <GoogleMapsView
            mode="directory"
            heightClass="h-80"
            markers={(data?.mapPins || []).map((p: any) => ({
              id: p.id,
              name: p.name,
              category: `${p.businessType} • ${p.category}`,
              address: p.address,
              city: p.city,
              latitude: p.latitude,
              longitude: p.longitude,
              href: `/businesses/${p.id}`,
            }))}
          />
        </div>

        <ReusableDataTable
          title="Locations & Localities Coverage"
          subtitle="Hyperlocal neighborhood coverage indexed from business branches."
          rows={data?.locations || []}
          columns={cols}
          loading={loading}
          dbConnected={data?.dbConnected}
          getSearchText={(r) => `${r.city} ${r.locality}`}
        />
      </div>
    );
  }

  // F2. NOTIFICATIONS
  if (activeModule === 'notifications') {
    const cols: DataColumn<any>[] = [
      { key: 'title', label: 'Title', render: (r) => <span className="font-bold">{r.title}</span> },
      { key: 'message', label: 'Message', render: (r) => <span className="line-clamp-1">{r.message}</span> },
      { key: 'recipientName', label: 'Recipient', render: (r) => <span>{r.recipientName}</span> },
      { key: 'status', label: 'Delivery', render: (r) => <StatusBadge status={r.channelStatus} /> },
    ];

    return (
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-3">
          <h3 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
            <Bell className="w-4 h-4 text-brand-500" /> Send Platform Notification
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            <input
              type="text"
              placeholder="Notification Title"
              value={notifForm.title}
              onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-500"
            />
            <input
              type="text"
              placeholder="Announcement or alert message..."
              value={notifForm.message}
              onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })}
              className="md:col-span-2 px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-brand-500"
            />
            <button
              type="button"
              onClick={() => {
                onRunAction('send_notification', undefined, notifForm, { title: 'Send to every active customer?', description: notifForm.title });
                setNotifForm({ title: '', message: '', notificationType: 'admin_broadcast' });
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 hover:bg-brand-600 text-white font-semibold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Broadcast Now
            </button>
          </div>
        </div>

        <ReusableDataTable
          title="Notification Delivery Log"
          rows={data?.notifications || []}
          columns={cols}
          loading={loading}
          dbConnected={data?.dbConnected}
          getSearchText={(r) => `${r.title} ${r.message} ${r.recipientName}`}
        />
      </div>
    );
  }

  // F3. REPORTS & FEEDBACK
  if (activeModule === 'reports') {
    const cols: DataColumn<any>[] = [
      { key: 'targetType', label: 'Target Type', render: (r) => <span className="font-bold capitalize">{r.targetType}</span> },
      { key: 'reason', label: 'Reason', render: (r) => <span>{r.reason}</span> },
      { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      {
        key: 'actions',
        label: 'Resolution',
        render: (r) => (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onRunAction('resolve_report', r.id, { status: 'actioned' })}
              className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-[11px] font-semibold cursor-pointer"
            >
              Resolve
            </button>
            <button
              type="button"
              onClick={() => onRunAction('resolve_report', r.id, { status: 'dismissed' })}
              className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 text-[11px] font-semibold cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        ),
      },
    ];

    return (
      <ReusableDataTable
        title="Reports, Complaints & Feedback"
        subtitle="Handle customer, shop, product, provider, and reel complaints with full resolution history."
        rows={data?.reports || []}
        columns={cols}
        loading={loading}
        dbConnected={data?.dbConnected}
        filterOptions={[
          { label: 'Pending', value: 'pending' },
          { label: 'Actioned', value: 'actioned' },
          { label: 'Dismissed', value: 'dismissed' },
        ]}
        getFilterValue={(r) => r.status}
        getSearchText={(r) => `${r.targetType} ${r.reason} ${r.status}`}
      />
    );
  }

  // F3B. CUSTOMER SUPPORT TICKETS
  if (activeModule === 'support-tickets') {
    const cols: DataColumn<any>[] = [
      {
        key: 'subject',
        label: 'Support Request',
        render: (r) => (
          <div>
            <div className="font-bold text-[#262930]">{r.subject}</div>
            <div className="text-xs text-[#262930]/75 mt-0.5 line-clamp-2">{r.description}</div>
            {r.adminResolutionNotes && (
              <div className="text-[11px] text-[#062B2A] mt-1 font-medium">
                Admin Note: {r.adminResolutionNotes}
              </div>
            )}
          </div>
        ),
      },
      {
        key: 'customer',
        label: 'Customer',
        render: (r) => (
          <div>
            <div className="font-semibold text-[#2C4643]">{r.customerName}</div>
            <div className="text-[11px] text-[#546C68]">{r.customerEmail || r.customerPhone || r.customerId}</div>
          </div>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        render: (r) => <StatusBadge status={r.status} />,
      },
      {
        key: 'actions',
        label: 'Actions',
        render: (r) => (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() =>
                onRunAction('resolve_support_ticket', r.id, {
                  status: 'in_review',
                  adminResolutionNotes: 'Assigned to Needora Support Desk for verification.',
                })
              }
              className="px-2.5 py-1 rounded-lg bg-[#F5F8F6] border border-[#0B7268]/55 text-[#095A54] text-xs font-semibold cursor-pointer hover:bg-[#DAE5E1]"
            >
              In Review
            </button>
            <button
              type="button"
              onClick={() =>
                onRunAction('resolve_support_ticket', r.id, {
                  status: 'resolved',
                  adminResolutionNotes: 'Resolved by Needora Admin.',
                })
              }
              className="px-2.5 py-1 rounded-lg bg-[#062B2A] text-[#FFFFFF] text-xs font-semibold cursor-pointer hover:bg-[#0A3B39]"
            >
              Resolve
            </button>
          </div>
        ),
      },
    ];

    return (
      <ReusableDataTable
        title="Customer Support Tickets"
        subtitle="Track and resolve every customer help & support ticket submitted across Needora."
        rows={data?.supportTickets || []}
        columns={cols}
        loading={loading}
        dbConnected={data?.dbConnected}
        getSearchText={(r) => `${r.subject} ${r.description} ${r.customerName} ${r.customerEmail} ${r.status}`}
      />
    );
  }

  // F3C. OFFLINE WALK-IN & POS SALES
  if (activeModule === 'offline-sales') {
    const cols: DataColumn<any>[] = [
      {
        key: 'customerName',
        label: 'Walk-in Customer',
        render: (r) => (
          <div>
            <div className="font-bold text-[#062B2A]">{r.customerName}</div>
            <div className="text-[11px] text-[#546C68]">{r.shopName}</div>
          </div>
        ),
      },
      {
        key: 'product',
        label: 'Product & Brand',
        render: (r) => (
          <div>
            <div className="font-semibold text-[#2C4643]">{r.brandModel}</div>
            <div className="text-[11px] text-[#546C68]">{r.productCategory}</div>
          </div>
        ),
      },
      {
        key: 'invoice',
        label: 'Invoice & Warranty',
        render: (r) => (
          <div>
            <div className="font-mono text-xs text-[#095A54] font-semibold">{r.invoiceNumber}</div>
            <div className="text-[11px] text-[#546C68]">
              {r.purchaseDate} &bull; {r.warrantyMonths} mo warranty
            </div>
          </div>
        ),
      },
    ];

    return (
      <ReusableDataTable
        title="Offline Walk-in & POS Sales Records"
        subtitle="Audit in-store walk-in customer purchases recorded by neighbourhood retailers."
        rows={data?.offlineSales || []}
        columns={cols}
        loading={loading}
        getSearchText={(r) => `${r.customerName} ${r.shopName} ${r.brandModel} ${r.invoiceNumber} ${r.productCategory}`}
      />
    );
  }

  // F4. VERIFICATION & KYC
  if (activeModule === 'kyc') {
    const cols: DataColumn<any>[] = [
      {
        key: 'businessName',
        label: 'Business / Owner',
        render: (r) => (
          <div>
            <div className="font-bold text-navy-900">{r.businessName}</div>
            <div className="text-[11px] text-slate-500">
              {r.ownerName} &bull; GSTIN: {r.gstin}
            </div>
          </div>
        ),
      },
      { key: 'documentType', label: 'Document Type', render: (r) => <span>{r.documentType}</span> },
      { key: 'status', label: 'KYC Status', render: (r) => <StatusBadge status={r.reviewStatus} /> },
      {
        key: 'actions',
        label: 'Verification Actions',
        render: (r) => (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setKycPreviewDoc(r);
                setKycRejectNotes(r.reviewNotes || '');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-navy-900 text-[11px] font-semibold cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" /> Inspect
            </button>
            <button
              type="button"
              onClick={() =>
                onRunAction('moderate_kyc', r.id, { reviewStatus: 'verified', reviewNotes: 'KYC approved by verification team' })
              }
              className="p-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
              title="Approve KYC"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ),
      },
    ];

    return (
      <div className="space-y-4">
        <ReusableDataTable
          title="Verification & KYC Submissions"
          subtitle="Restricted review queue for merchant licenses, GSTIN certificates, and identity proofs."
          rows={data?.kycQueue || []}
          columns={cols}
          loading={loading}
          dbConnected={data?.dbConnected}
          filterOptions={[
            { label: 'Pending', value: 'pending' },
            { label: 'Verified', value: 'verified' },
            { label: 'Rejected', value: 'rejected' },
          ]}
          getFilterValue={(r) => r.reviewStatus}
          getSearchText={(r) => `${r.businessName} ${r.ownerName} ${r.gstin} ${r.documentType}`}
        />

        {renderKycModal()}
      </div>
    );
  }

  // G1. ADMIN ROLES & PERMISSIONS
  if (activeModule === 'roles') {
    const roleCols: DataColumn<any>[] = [
      {
        key: 'name',
        label: 'Administrator',
        render: (r) => (
          <div>
            <div className="font-bold text-navy-900">{r.name}</div>
            <div className="text-[11px] text-slate-500">{r.email}</div>
          </div>
        ),
      },
      { key: 'role', label: 'Current Role', render: (r) => <StatusBadge status={r.role} /> },
      {
        key: 'actions',
        label: 'Assign RBAC Role',
        render: (r) => (
          <select
            value={r.role}
            disabled={r.id === adminSession.userId}
            onChange={(e) =>
              onRunAction('update_admin_role', r.id, { role: e.target.value })
            }
            className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs bg-white disabled:opacity-50"
          >
            <option value="super_admin">Super Admin</option>
            <option value="admin">Admin</option>
            <option value="moderator">Moderator</option>
            <option value="content_manager">Content Manager</option>
            <option value="verification_manager">Verification Manager</option>
          </select>
        ),
      },
    ];

    return (
      <div className="space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
          <h3 className="font-display text-base font-bold text-navy-900 flex items-center gap-2">
            <UserCog className="w-4 h-4 text-brand-500" /> RBAC Permission Tiers
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {(Object.keys(ADMIN_ROLE_LABELS) as AdminRoleKey[]).map((key) => (
              <div key={key} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-xs font-bold text-navy-900">{ADMIN_ROLE_LABELS[key]}</div>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                  {ADMIN_ROLE_DESCRIPTIONS[key]}
                </p>
              </div>
            ))}
          </div>
        </div>

        <ReusableDataTable
          title="Admin Role Assignments"
          subtitle="Self-privilege elevation is blocked by server-side RBAC policy."
          rows={data?.adminUsers || []}
          columns={roleCols}
          loading={loading}
          dbConnected={data?.dbConnected}
          getSearchText={(r) => `${r.name} ${r.email} ${r.role}`}
        />
      </div>
    );
  }

  // G2. ACTIVITY LOGS
  if (activeModule === 'logs') {
    const logCols: DataColumn<any>[] = [
      { key: 'createdAt', label: 'Timestamp', render: (r) => <span>{new Date(r.createdAt).toLocaleString()}</span> },
      { key: 'actor', label: 'Admin Identity', render: (r) => <span className="font-semibold">{r.actorName}</span> },
      { key: 'action', label: 'Action', render: (r) => <StatusBadge status={r.action} /> },
      {
        key: 'entity',
        label: 'Affected Record',
        render: (r) => (
          <span>
            {r.entityType}: {r.entityId}
          </span>
        ),
      },
    ];
    return (
      <ReusableDataTable
        title="Security & Operations Audit Logs"
        subtitle="Immutable trail of logins, approvals, rejections, role modifications, and config updates."
        rows={data?.auditLogs || []}
        columns={logCols}
        loading={loading}
        dbConnected={data?.dbConnected}
        getSearchText={(r) => `${r.action} ${r.entityType} ${r.entityId} ${r.actorName}`}
      />
    );
  }

  // G3. PLATFORM SETTINGS
  if (activeModule === 'settings') {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5 max-w-3xl">
        <div>
          <h2 className="font-display text-lg font-bold text-navy-900">Platform Settings</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Global operational switches persisted in `admin_settings`. Zero checkout/escrow/courier flags enabled.
          </p>
        </div>

        <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200/70">
          <div>
            <div className="text-xs font-bold text-navy-900">Public Maintenance Banner</div>
            <div className="text-[11px] text-slate-500">
              Temporarily display maintenance notice on customer discovery endpoints.
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = !maintenanceMode;
              setMaintenanceMode(next);
              onRunAction('update_platform_settings', undefined, {
                key: 'maintenance_mode',
                value: { enabled: next },
              });
            }}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
              maintenanceMode ? 'bg-brand-500 text-white' : 'bg-slate-200 text-navy-900'
            }`}
          >
            {maintenanceMode ? 'Enabled' : 'Disabled'}
          </button>
        </div>
      </div>
    );
  }

  if (activeModule !== 'profile') return null;

  // H. ADMIN PROFILE
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs max-w-xl space-y-4">
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-navy-900 text-white text-xl font-bold flex items-center justify-center">
          {adminSession.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <h2 className="font-display text-lg font-bold text-navy-900">{adminSession.name}</h2>
          <p className="text-xs text-slate-500">{adminSession.email}</p>
          <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[11px] font-bold">
            {ADMIN_ROLE_LABELS[adminSession.role]}
          </span>
        </div>
      </div>
      <div className="text-xs text-slate-600 pt-3 border-t border-slate-100 leading-relaxed">
        {ADMIN_ROLE_DESCRIPTIONS[adminSession.role]}
      </div>
    </div>
  );
}
