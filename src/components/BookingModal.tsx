'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle,
  Send,
  BellRing,
} from 'lucide-react';
import { ServiceItem } from '@/types';
import { saveEnquiry, getCurrentUser } from '@/lib/storage';

export interface BookingModalProps {
  service?: ServiceItem | null;
  serviceName?: string;
  category?: string;
  providerName?: string;
  businessName?: string;
  businessId?: string;
  isOpen?: boolean;
  onClose: () => void;
  onOrderPlaced?: (enquiryData: any) => void;
}

export default function BookingModal({
  service,
  serviceName,
  category,
  providerName,
  businessName,
  businessId,
  isOpen = true,
  onClose,
  onOrderPlaced,
}: BookingModalProps) {
  const title = service?.title || serviceName || 'General Enquiry';
  const provider = businessName || service?.providerName || providerName || 'Verified Merchant';
  const cat = service?.category || category || 'General';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [preferredTime, setPreferredTime] = useState('Immediate Callback (Within 15 mins)');
  const [clientIssue, setClientIssue] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [enquiryRef, setEnquiryRef] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const user = getCurrentUser();
    if (user) {
      setFullName(user.name);
      setPhone(user.phone);
    }
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.authenticated && d.session) {
          setFullName((prev) => prev || d.session.name || '');
          setPhone((prev) => prev || d.session.phone || '');
        }
      })
      .catch(() => {});
    setIsSuccess(false);
  }, [isOpen, businessId, title]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const saved = await saveEnquiry({
        businessId: businessId || '',
        businessName: provider,
        category: cat,
        customerName: fullName,
        customerPhone: phone,
        location,
        requirement: clientIssue,
        preferredTime,
        businessPhone: '',
        businessWhatsapp: '',
        businessAddress: `${location}`,
      });

      setEnquiryRef(saved.enquiryRef);
      setIsSuccess(true);

      if (onOrderPlaced) {
        onOrderPlaced({
          orderNumber: saved.enquiryRef,
          serviceTitle: title,
          customerName: fullName,
          phone,
          location,
          issue: clientIssue,
          preferredTime,
          merchantName: provider,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save your enquiry.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen || (!service && !serviceName && !businessName)) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#292D29]/60 backdrop-blur-xs cursor-pointer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="nd-3d-surface w-full max-w-lg rounded-3xl overflow-hidden cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header — Forest Green & Warm Gold Needora Theme */}
        <div
          className="flex items-center justify-between p-5 border-b border-[#C49A55]/35 text-[#FFF9F0]"
          style={{ background: 'linear-gradient(135deg, #244B38 0%, #1d3c2c 100%)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#C49A55] text-[#292D29] flex items-center justify-center shadow-sm">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#FFF9F0]">
                {isSuccess ? 'Enquiry Sent to Merchant' : `Send Free Enquiry — ${title}`}
              </h3>
              <p className="text-[11px] text-[#DDE8DC]">
                Direct lead message dispatched to {provider}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onClose();
            }}
            className="p-2 text-[#DDE8DC] hover:text-[#FFF9F0] hover:bg-[#FFF9F0]/15 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSuccess ? (
          <div className="p-8 text-center space-y-4 bg-[#FFF9F0]">
            <div className="w-16 h-16 bg-[#DDE8DC] text-[#244B38] rounded-full flex items-center justify-center mx-auto border border-[#C49A55]/45 shadow-sm">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div>
              <h4 className="text-xl font-bold text-[#292D29]">Enquiry Dispatched to Merchant!</h4>
              <p className="text-xs text-[#87966A] mt-1">
                Enquiry Reference: <span className="font-mono font-bold text-[#244B38]">{enquiryRef}</span>
              </p>
            </div>

            <div className="bg-[#F3EBDD] rounded-2xl p-4 text-xs text-[#292D29] text-left space-y-2 border border-[#B99B7B]/45">
              <div className="flex items-center gap-2 font-bold text-[#244B38]">
                <BellRing className="w-4 h-4 text-[#C49A55] shrink-0" />
                <span>Instant Merchant Alert Dispatched</span>
              </div>
              <p className="text-[11px] text-[#292D29]/80 leading-relaxed">
                Your enquiry was sent directly to <strong className="font-semibold">{provider}</strong>:
              </p>
              <div className="bg-[#FFF9F0] p-3 rounded-xl font-mono text-[11px] text-[#292D29] border border-[#B99B7B]/35">
                &ldquo;New Client Enquiry from <span className="font-bold">{fullName}</span> ({phone}). Issue: <span className="font-bold">{clientIssue}</span>. Callback requested: {preferredTime}.&rdquo;
              </div>
              <p className="text-[10px] text-[#244B38] pt-1 font-semibold">
                ✓ ₹0 platform fee. The verified merchant will contact your mobile number directly.
              </p>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onClose();
              }}
              className="nd-3d-btn w-full py-3 rounded-xl font-bold text-xs cursor-pointer"
            >
              Done &amp; Return to Storefront
            </button>
          </div>
        ) : (
          <form onSubmit={handleConfirm} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto bg-[#FFF9F0]">
            {/* Summary Card */}
            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#F3EBDD] border border-[#B99B7B]/45">
              {service?.image ? (
                <img
                  src={service.image}
                  alt={title}
                  className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#B99B7B]/30"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-[#244B38] text-[#FFF9F0] font-bold flex items-center justify-center shrink-0">
                  {title.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="text-[10px] font-bold text-[#87966A] uppercase tracking-wider">{cat}</div>
                <div className="text-sm font-bold text-[#292D29] truncate">{title}</div>
                <div className="text-xs text-[#87966A]">{provider}</div>
              </div>
              <span className="px-2.5 py-1 bg-[#DDE8DC] text-[#244B38] text-[10px] font-bold rounded-full shrink-0 border border-[#244B38]/20">
                100% Free
              </span>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#292D29] mb-1">Your Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#B99B7B]/50 rounded-xl focus:border-[#244B38] outline-none text-[#292D29] font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#292D29] mb-1">Your Mobile Phone (for SMS / Call) *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#B99B7B]/50 rounded-xl focus:border-[#244B38] outline-none text-[#292D29] font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292D29] mb-1">Your Neighbourhood / Address</label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Nidamanuru, Ramavarapadu or Vijayawada"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#B99B7B]/50 rounded-xl focus:border-[#244B38] outline-none text-[#292D29] font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292D29] mb-1">
                  Describe Your Issue / Requirement for the Merchant *
                </label>
                <textarea
                  required
                  rows={3}
                  value={clientIssue}
                  onChange={(e) => setClientIssue(e.target.value)}
                  placeholder="e.g. Need Daikin split AC quotation or installation slot in Nidamanuru..."
                  className="w-full px-3 py-2 text-xs bg-white border border-[#B99B7B]/50 rounded-xl focus:border-[#244B38] outline-none text-[#292D29] font-medium resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292D29] mb-1">Preferred Time for Merchant to Call</label>
                <select
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#B99B7B]/50 rounded-xl focus:border-[#244B38] outline-none text-[#292D29] font-medium"
                >
                  <option>Immediate Callback (Within 15 mins)</option>
                  <option>Today Afternoon (12 PM - 3 PM)</option>
                  <option>Today Evening (5 PM - 8 PM)</option>
                  <option>Tomorrow Morning (9 AM - 12 PM)</option>
                </select>
              </div>
            </div>

            <div className="p-3 bg-[#F3EBDD] rounded-2xl border border-[#B99B7B]/45 flex items-center justify-between text-xs text-[#292D29]">
              <span className="font-medium">Direct Enquiry Fee:</span>
              <span className="font-bold text-[#244B38] uppercase">100% Free Local Enquiry</span>
            </div>

            {error && (
              <p role="alert" className="text-xs font-semibold text-[#9b3d28]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="nd-3d-btn w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4 text-[#C49A55]" />
              <span>{saving ? 'Sending Enquiry…' : `Send Enquiry to ${provider}`}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
