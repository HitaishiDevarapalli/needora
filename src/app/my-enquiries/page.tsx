'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import BottomCtaSection from '@/components/BottomCtaSection';
import { CustomerEnquiry } from '@/types';
import {
  MessageSquare,
  Phone,
  MapPin,
  CheckCircle2,
  ArrowLeft,
  AlertCircle,
  X,
  Search,
  Scale,
} from 'lucide-react';

export default function MyEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<CustomerEnquiry[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/enquiries', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load enquiries.');
        setEnquiries(Array.isArray(data.data) ? data.data : []);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      });
    return () => controller.abort();
  }, []);

  const [activeFilter, setActiveFilter] = useState<
    'All' | 'Quotes Received' | 'Awaiting Response' | 'Business Responded' | 'Closed'
  >('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEnquiry, setSelectedEnquiry] = useState<CustomerEnquiry | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);
  const [compareModalOpen, setCompareModalOpen] = useState(false);

  const filteredEnquiries = enquiries.filter((item) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      (item.businessName || '').toLowerCase().includes(q) ||
      (item.requirement || '').toLowerCase().includes(q) ||
      (item.enquiryRef || '').toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (activeFilter === 'Quotes Received') return item.status === 'Quote Provided';
    if (activeFilter === 'Awaiting Response')
      return item.status === 'Submitted' || item.status === 'Sent to Business' || item.status === 'Delivered';
    if (activeFilter === 'Business Responded')
      return item.status === 'Business Responded' || item.status === 'Customer Contacted';
    if (activeFilter === 'Closed') return item.status === 'Closed';

    return true;
  });

  const handleCloseEnquiry = async (id: string) => {
    try {
      const response = await fetch('/api/enquiries/' + id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'Closed' }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to close enquiry.');
      setEnquiries((previous) =>
        previous.map((enquiry) => (enquiry.id === id ? { ...enquiry, status: 'Closed' } : enquiry)),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to close enquiry.');
    }
  };

  return (
    <div className="premium-site min-h-screen flex flex-col font-sans text-[#ecfdf5]">
      <Header />
      {error && (
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <p
            role="alert"
            className="rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-sm font-medium text-rose-200 backdrop-blur-md"
          >
            {error}
          </p>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Top Navigation Row with Back Button */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== 'undefined' && window.history.length > 1) {
                  window.history.back();
                } else {
                  window.location.href = '/';
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-emerald-400/25 bg-[#06241a]/75 hover:bg-emerald-500/15 text-xs font-semibold text-[#ecfdf5] backdrop-blur-md transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#34d399]" />
              <span>Back</span>
            </button>

            <nav className="text-xs text-[#9bcbb8] flex items-center gap-2">
              <Link href="/" className="hover:text-[#34d399] transition-colors">
                Home
              </Link>
              <span>/</span>
              <span className="text-[#ecfdf5] font-semibold">My Enquiries &amp; Leads</span>
            </nav>
          </div>

          <button
            type="button"
            onClick={() => setCompareModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#07291e]/80 hover:bg-emerald-500/15 border border-emerald-400/25 text-[#ecfdf5] text-xs font-semibold backdrop-blur-md transition-all cursor-pointer"
          >
            <Scale className="w-4 h-4 text-[#34d399]" />
            <span>Compare Received Quotations</span>
          </button>
        </div>

        {/* Dashboard Title & Quick Stats */}
        <div className="nd-3d-surface rounded-3xl p-6 sm:p-8 mb-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-emerald-400/15">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[#6ee7b7] text-xs font-bold mb-3">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Customer Enquiry Dashboard</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#ecfdf5] tracking-tight">
                My Enquiries &amp; Direct Leads
              </h1>
              <p className="text-xs sm:text-sm text-[#9bcbb8] mt-1.5 max-w-2xl">
                Track your real-time requests sent to local shops, service technicians, and verified businesses. Connect directly via Call, WhatsApp, or request an in-person callback.
              </p>
            </div>

            {/* Quick Metrics */}
            <div className="flex items-center gap-3">
              <div className="px-5 py-3.5 rounded-2xl bg-[#041a12]/70 border border-emerald-400/20 text-center min-w-[96px]">
                <div className="text-xl font-black text-[#ecfdf5]">{enquiries.length}</div>
                <div className="text-[10px] uppercase tracking-wider font-bold text-[#9bcbb8]">Total Sent</div>
              </div>
              <div className="px-5 py-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-center min-w-[96px]">
                <div className="text-xl font-black text-[#34d399]">
                  {enquiries.filter((e) => e.status === 'Quote Provided' || e.status === 'Business Responded').length}
                </div>
                <div className="text-[10px] uppercase tracking-wider font-bold text-[#6ee7b7]">Responses</div>
              </div>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="pt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#6ee7b7] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by business name, requirement, or ref..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-xs bg-[#041a12]/80 border border-emerald-400/25 rounded-xl focus:outline-none focus:border-[#34d399] focus:ring-2 focus:ring-emerald-400/25 font-medium text-[#ecfdf5] placeholder:text-[#7fb19d]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {(['All', 'Quotes Received', 'Business Responded', 'Awaiting Response', 'Closed'] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveFilter(tab)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      activeFilter === tab
                        ? 'bg-gradient-to-r from-[#10b981] to-[#34d399] text-[#03140e] shadow-md shadow-emerald-500/20'
                        : 'bg-[#041a12]/70 border border-emerald-400/15 text-[#b7e4d3] hover:bg-emerald-500/15 hover:text-[#ecfdf5]'
                    }`}
                  >
                    {tab}
                  </button>
                ),
              )}
            </div>
          </div>
        </div>

        {/* Enquiries List */}
        <div className="space-y-4 mb-14">
          {filteredEnquiries.length === 0 ? (
            <div className="nd-3d-card rounded-3xl p-12 text-center space-y-3">
              <MessageSquare className="w-10 h-10 text-[#34d399]/60 mx-auto" />
              <h3 className="text-base font-bold text-[#ecfdf5]">No enquiries found</h3>
              <p className="text-xs text-[#9bcbb8] max-w-md mx-auto">
                No customer enquiries matched your search or selected filter. Explore verified local shops and services on Needora to send a free direct enquiry anytime.
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-3">
                <Link
                  href="/services"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#10b981] to-[#34d399] text-[#03140e] font-bold text-xs rounded-xl shadow-md shadow-emerald-500/20 hover:brightness-110 transition-all"
                >
                  <span>Browse Services</span>
                </Link>
                <Link
                  href="/shops"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#06241a]/80 border border-emerald-400/30 text-[#ecfdf5] font-semibold text-xs rounded-xl hover:bg-emerald-500/15 transition-all"
                >
                  <span>Explore Nearby Shops</span>
                </Link>
              </div>
            </div>
          ) : (
            filteredEnquiries.map((enq) => (
              <div key={enq.id} className="nd-3d-card rounded-2xl p-5 sm:p-6 space-y-4">
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-400/15 pb-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xs font-bold text-[#6ee7b7] bg-emerald-500/15 border border-emerald-400/25 px-2.5 py-0.5 rounded-lg">
                      {enq.enquiryRef}
                    </span>
                    <span className="text-emerald-400/40">&bull;</span>
                    <h3 className="text-sm sm:text-base font-bold text-[#ecfdf5]">{enq.businessName}</h3>
                    <span className="text-[11px] text-[#9bcbb8] font-medium">({enq.category})</span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="text-[11px] text-[#9bcbb8] font-medium">{enq.date}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        enq.status === 'Quote Provided'
                          ? 'bg-violet-500/20 text-violet-200 border-violet-400/30'
                          : enq.status === 'Business Responded'
                          ? 'bg-emerald-500/20 text-[#6ee7b7] border-emerald-400/35'
                          : enq.status === 'Customer Contacted'
                          ? 'bg-sky-500/20 text-sky-200 border-sky-400/30'
                          : enq.status === 'Closed'
                          ? 'bg-white/10 text-[#9bcbb8] border-white/15'
                          : 'bg-amber-500/20 text-amber-200 border-amber-400/30'
                      }`}
                    >
                      {enq.status}
                    </span>
                  </div>
                </div>

                {/* Requirement & Merchant Response Body */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
                  <div className="lg:col-span-6 bg-[#041a12]/70 p-4 rounded-xl border border-emerald-400/15 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#6ee7b7]">
                      Your Submitted Requirement
                    </div>
                    <p className="text-[#ecfdf5] font-medium leading-relaxed">&ldquo;{enq.requirement}&rdquo;</p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9bcbb8] pt-1">
                      <span>Area: {enq.location || 'Local Area'}</span>
                      <span>&bull;</span>
                      <span>Callback: {enq.preferredTime}</span>
                    </div>
                  </div>

                  <div className="lg:col-span-6 bg-emerald-500/10 p-4 rounded-xl border border-emerald-400/20 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#34d399]">
                      Latest Merchant Response &amp; Notes
                    </div>
                    {enq.merchantResponse ? (
                      <p className="text-[#ecfdf5] font-medium leading-relaxed">{enq.merchantResponse}</p>
                    ) : (
                      <p className="text-[#9bcbb8] italic">
                        Merchant has received instant notification. Direct response expected shortly within SLA.
                      </p>
                    )}
                    {enq.quotationDetails && (
                      <div className="bg-[#041a12]/80 p-2.5 rounded-lg border border-emerald-400/25 text-[11px] text-[#d1fae5] font-semibold mt-1">
                        Quotation Overview: {enq.quotationDetails}
                      </div>
                    )}
                  </div>
                </div>

                {/* Direct Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3.5 border-t border-emerald-400/15">
                  <div className="text-[11px] text-[#9bcbb8] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#34d399]" />
                    <span>{enq.businessAddress}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`tel:${(enq.businessPhone || '').replace(/[^0-9+]/g, '')}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#10b981] to-[#34d399] hover:brightness-110 text-[#03140e] font-bold text-xs shadow-sm transition-all"
                      title="Direct phone dialler"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call Business</span>
                    </a>

                    <a
                      href={`https://wa.me/${enq.businessWhatsapp}?text=${encodeURIComponent(
                        `Hello ${enq.businessName}, I am following up on my enquiry (${enq.enquiryRef}) on Needora.`,
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-[#ecfdf5] font-bold text-xs transition-all"
                      title="Open WhatsApp chat"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#34d399]" />
                      <span>WhatsApp</span>
                    </a>

                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent(
                        enq.businessName + ' ' + enq.businessAddress,
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-emerald-400/20 bg-[#041a12]/70 hover:bg-emerald-500/15 text-[#d1fae5] text-xs font-semibold transition-all"
                      title="Get directions in Google Maps"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#34d399]" />
                      <span>Directions</span>
                    </a>

                    {enq.status !== 'Closed' && (
                      <button
                        type="button"
                        onClick={() => handleCloseEnquiry(enq.id)}
                        className="px-3.5 py-1.5 rounded-xl border border-emerald-400/20 bg-[#041a12]/70 hover:bg-emerald-500/15 text-[#b7e4d3] hover:text-[#ecfdf5] text-xs font-semibold transition-all cursor-pointer"
                        title="Mark requirement fulfilled"
                      >
                        Close Enquiry
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEnquiry(enq);
                        setReportModalOpen(true);
                      }}
                      className="px-2.5 py-1.5 text-[#9bcbb8] hover:text-rose-300 text-xs transition-colors cursor-pointer"
                      title="Report issue with business or enquiry"
                    >
                      Report
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* COMPARE QUOTATIONS MODAL */}
        {compareModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md cursor-pointer"
            onClick={(e) => {
              if (e.target === e.currentTarget) setCompareModalOpen(false);
            }}
          >
            <div
              className="nd-3d-surface w-full max-w-3xl rounded-3xl overflow-hidden cursor-default border border-emerald-400/25"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-5 border-b border-emerald-400/15 flex items-center justify-between bg-[#041a12]/80">
                <div className="flex items-center gap-2.5">
                  <Scale className="w-5 h-5 text-[#34d399]" />
                  <div>
                    <h3 className="font-bold text-[#ecfdf5] text-base">Informational Quotation Comparison</h3>
                    <p className="text-xs text-[#9bcbb8]">
                      Compare responses from multiple merchants for your requirements
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setCompareModalOpen(false)}
                  className="p-2 text-[#9bcbb8] hover:text-[#ecfdf5] hover:bg-emerald-500/15 rounded-full cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                <div className="p-3.5 bg-emerald-500/10 border border-emerald-400/25 rounded-2xl text-xs text-[#d1fae5] leading-relaxed">
                  <strong className="text-[#34d399]">Notice:</strong> Quotations below are directly provided by local
                  merchants for discussion. You and the business decide final terms independently.
                </div>

                {enquiries.filter((e) => e.quotationDetails || e.merchantResponse).length === 0 ? (
                  <p className="text-center text-xs text-[#9bcbb8] py-8">
                    No merchant quotations received yet. Send enquiries to two or more merchants to compare quotes here.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {enquiries
                      .filter((e) => e.quotationDetails || e.merchantResponse)
                      .slice(0, 2)
                      .map((item) => (
                        <div
                          key={item.id}
                          className="p-4 rounded-2xl border border-emerald-400/20 bg-[#041a12]/75 space-y-3"
                        >
                          <div className="flex items-center justify-between border-b border-emerald-400/15 pb-2">
                            <span className="font-bold text-sm text-[#ecfdf5]">{item.businessName}</span>
                            <span className="font-mono text-[10px] text-[#6ee7b7] bg-emerald-500/15 px-2 py-0.5 rounded font-bold">
                              {item.enquiryRef}
                            </span>
                          </div>
                          <div className="text-xs space-y-1">
                            <span className="text-[10px] uppercase font-bold text-[#9bcbb8]">Merchant Response</span>
                            <p className="text-[#d1fae5]">{item.merchantResponse}</p>
                          </div>
                          {item.quotationDetails && (
                            <div className="text-xs space-y-1 bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-400/20">
                              <span className="text-[10px] uppercase font-bold text-[#34d399]">Quote Scope</span>
                              <p className="text-[#ecfdf5] font-semibold">{item.quotationDetails}</p>
                            </div>
                          )}
                          <div className="pt-2 flex gap-2">
                            <a
                              href={`tel:${(item.businessPhone || '').replace(/[^0-9+]/g, '')}`}
                              className="flex-1 py-2 text-center rounded-xl bg-gradient-to-r from-[#10b981] to-[#34d399] text-[#03140e] font-bold text-xs"
                            >
                              Call Business
                            </a>
                            <a
                              href={`https://wa.me/${item.businessWhatsapp}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 py-2 text-center rounded-xl bg-emerald-500/20 border border-emerald-400/35 text-[#ecfdf5] font-bold text-xs"
                            >
                              WhatsApp
                            </a>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* REPORT ISSUE MODAL */}
        {reportModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md cursor-pointer"
            onClick={(e) => {
              if (e.target === e.currentTarget) setReportModalOpen(false);
            }}
          >
            <div
              className="nd-3d-surface w-full max-w-md rounded-3xl overflow-hidden cursor-default border border-emerald-400/25"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-5 border-b border-emerald-400/15 flex items-center justify-between bg-[#041a12]/80">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-rose-400" />
                  <h3 className="font-bold text-[#ecfdf5] text-base">Report Listing or Enquiry</h3>
                </div>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setReportModalOpen(false)}
                  className="p-2 text-[#9bcbb8] hover:text-[#ecfdf5] hover:bg-emerald-500/15 rounded-full cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {reportSuccess ? (
                <div className="p-8 text-center space-y-3">
                  <div className="w-14 h-14 bg-emerald-500/15 border border-emerald-400/30 text-[#34d399] rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h4 className="font-bold text-[#ecfdf5] text-base">Report Submitted to Trust &amp; Safety</h4>
                  <p className="text-xs text-[#9bcbb8]">
                    Our compliance team has received your report regarding {selectedEnquiry?.businessName}. We will
                    audit this listing within 24 hours.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setReportModalOpen(false);
                      setReportSuccess(false);
                    }}
                    className="w-full py-2.5 bg-gradient-to-r from-[#10b981] to-[#34d399] text-[#03140e] font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setReportSuccess(true);
                  }}
                  className="p-6 space-y-4 text-xs"
                >
                  <div>
                    <label className="block font-semibold text-[#d1fae5] mb-1.5">Reason for Report</label>
                    <select className="w-full px-3 py-2.5 bg-[#041a12]/80 border border-emerald-400/25 rounded-xl font-medium text-[#ecfdf5]">
                      <option>Incorrect phone number or business details</option>
                      <option>Merchant did not respond within SLA</option>
                      <option>Suspected duplicate or unauthorized listing</option>
                      <option>Unprofessional conduct or misleading quotation</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-[#d1fae5] mb-1.5">Additional Details</label>
                    <textarea
                      rows={3}
                      placeholder="Please describe what happened..."
                      className="w-full px-3 py-2.5 bg-[#041a12]/80 border border-emerald-400/25 rounded-xl font-medium text-[#ecfdf5] placeholder:text-[#7fb19d] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    Submit Report to Administrators
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </main>

      <BottomCtaSection />
    </div>
  );
}
