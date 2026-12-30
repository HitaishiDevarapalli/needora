'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import AccountShell, { Nothing, StatusTag, Trouble, accountButton, accountButtonLight } from '@/components/app/AccountShell';
import { CustomerEnquiry } from '@/types';
import {
  MessageSquare,
  Phone,
  MapPin,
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
    <AccountShell
      title="Enquiries"
      subtitle="Messages you’ve sent to shops and service providers, and their replies."
      action={enquiries.length > 1 ? <button type="button" onClick={() => setCompareModalOpen(true)} className={accountButtonLight}><Scale className="h-5 w-5 text-[#0B7268]" /> Compare quotes</button> : undefined}
    >
      {error && <Trouble>{error}</Trouble>}
      <div>
        <div>
          {/* Search & Filter Bar */}
          <div className="mb-5 flex flex-col gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#0B7268] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search your enquiries"
                aria-label="Search your enquiries"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-11 pl-10 pr-4 text-base bg-white border border-[#CFDDD8] rounded-xl focus:outline-none focus:border-[#0B7268] focus:ring-2 focus:ring-[#E3F1EC]/40 font-medium text-[#062B2A] placeholder:text-[#546C68]/60"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {(['All', 'Quotes Received', 'Business Responded', 'Awaiting Response', 'Closed'] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveFilter(tab)}
                    className={`min-h-10 px-3.5 rounded-lg text-[15px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      activeFilter === tab
                        ? 'bg-[#E3F1EC] text-[#095A54]'
                        : 'text-[#546C68] hover:bg-[#F5F8F6]'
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
            enquiries.length
              ? <p className="py-8 text-[#546C68]">No enquiries match. Clear the search or choose “All”.</p>
              : !error && <Nothing title="No enquiries yet" text="Ask a business a question or request a price. Their reply will show up here." href="/services" action="Find a service" />
          ) : (
            filteredEnquiries.map((enq) => (
              <article key={enq.id} className="space-y-4 rounded-2xl border border-[#DAE5E1] p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">{enq.businessName}</h2>
                    <p className="text-[15px] text-[#546C68]">{enq.category} · {enq.date} · {enq.enquiryRef}</p>
                  </div>
                  <StatusTag status={enq.status} />
                </div>
                <dl className="grid gap-4 md:grid-cols-2">
                  <div><dt className="text-sm font-semibold text-[#546C68]">You asked</dt><dd className="mt-0.5 leading-relaxed">{enq.requirement}</dd></div>
                  <div>
                    <dt className="text-sm font-semibold text-[#546C68]">Their reply</dt>
                    <dd className="mt-0.5 leading-relaxed">{enq.merchantResponse || <span className="text-[#546C68]">No reply yet. You can also call or WhatsApp them.</span>}</dd>
                    {enq.quotationDetails && <dd className="mt-1 font-semibold">Quote: {enq.quotationDetails}</dd>}
                  </div>
                </dl>

                {/* Direct Action Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E6EEEB]">
                  <div className="text-[15px] text-[#546C68] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#0B7268]" />
                    <span>{enq.businessAddress}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`tel:${(enq.businessPhone || '').replace(/[^0-9+]/g, '')}`}
                      className={accountButton}
                      title="Direct phone dialler"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Call</span>
                    </a>

                    <a
                      href={`https://wa.me/${enq.businessWhatsapp}?text=${encodeURIComponent(
                        `Hello ${enq.businessName}, I am following up on my enquiry (${enq.enquiryRef}) on Needora.`,
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={accountButtonLight}
                      title="Open WhatsApp chat"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#0B7268]" />
                      <span>WhatsApp</span>
                    </a>

                    <a
                      href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(
                        enq.businessName + ' ' + enq.businessAddress,
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={accountButtonLight}
                      title="Get directions in OpenStreetMap"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#0B7268]" />
                      <span>Directions</span>
                    </a>

                    {enq.status !== 'Closed' && (
                      <button
                        type="button"
                        onClick={() => handleCloseEnquiry(enq.id)}
                        className={accountButtonLight}
                        title="Mark requirement fulfilled"
                      >
                        Mark as done
                      </button>
                    )}

<Link href="/profile/help" className="inline-flex min-h-11 items-center px-2 text-[15px] text-[#546C68] hover:text-[#B42318]">Report a problem</Link>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        {/* COMPARE QUOTATIONS MODAL */}
        {compareModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm cursor-pointer"
            onClick={(e) => {
              if (e.target === e.currentTarget) setCompareModalOpen(false);
            }}
          >
            <div
              className="nd-3d-surface w-full max-w-3xl rounded-3xl overflow-hidden cursor-default border border-[#062B2A]/20 bg-white"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-5 border-b border-[#062B2A]/20 flex items-center justify-between bg-[#F5F8F6]">
                <div className="flex items-center gap-2.5">
                  <Scale className="w-5 h-5 text-[#0B7268]" />
                  <div>
                    <h3 className="font-bold text-[#062B2A] text-base">Informational Quotation Comparison</h3>
                    <p className="text-xs text-[#546C68]">
                      Compare responses from multiple merchants for your requirements
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setCompareModalOpen(false)}
                  className="p-2 text-[#546C68] hover:text-[#062B2A] hover:bg-white rounded-full cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                <div className="p-3.5 bg-[#F5F8F6]/70 border border-[#062B2A]/20 rounded-2xl text-xs text-[#062B2A] leading-relaxed">
                  <strong className="text-[#0B7268]">Notice:</strong> Quotations below are directly provided by local
                  merchants for discussion. You and the business decide final terms independently.
                </div>

                {enquiries.filter((e) => e.quotationDetails || e.merchantResponse).length === 0 ? (
                  <p className="text-center text-xs text-[#546C68] py-8">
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
                          className="p-4 rounded-2xl border border-[#062B2A]/20 bg-[#F5F8F6]/40 space-y-3"
                        >
                          <div className="flex items-center justify-between border-b border-[#062B2A]/20 pb-2">
                            <span className="font-bold text-sm text-[#062B2A]">{item.businessName}</span>
                            <span className="font-mono text-[10px] text-[#0B7268] bg-[#F5F8F6] px-2 py-0.5 rounded font-bold border border-[#062B2A]/15">
                              {item.enquiryRef}
                            </span>
                          </div>
                          <div className="text-xs space-y-1">
                            <span className="text-[10px] uppercase font-bold text-[#546C68]">Merchant Response</span>
                            <p className="text-[#062B2A]">{item.merchantResponse}</p>
                          </div>
                          {item.quotationDetails && (
                            <div className="text-xs space-y-1 bg-white p-2.5 rounded-xl border border-[#062B2A]/20">
                              <span className="text-[10px] uppercase font-bold text-[#0B7268]">Quote Scope</span>
                              <p className="text-[#062B2A] font-semibold">{item.quotationDetails}</p>
                            </div>
                          )}
                          <div className="pt-2 flex gap-2">
                            <a
                              href={`tel:${(item.businessPhone || '').replace(/[^0-9+]/g, '')}`}
                              className="flex-1 py-2 text-center rounded-xl bg-[#062B2A] text-white font-bold text-xs hover:bg-[#222C3F]"
                            >
                              Call Business
                            </a>
                            <a
                              href={`https://wa.me/${item.businessWhatsapp}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 py-2 text-center rounded-xl bg-[#F5F8F6] border border-[#062B2A]/20 text-[#062B2A] font-bold text-xs hover:bg-[#E3F1EC]/60"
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
      </div>
    </AccountShell>
  );
}
