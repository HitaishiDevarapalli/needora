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
import { getClientAuthSession } from '@/lib/auth/clientSessionCache';
import { getStoredAutofill, saveAutofillDetails } from '@/lib/autofill';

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
    const cachedAutofill = getStoredAutofill();
    setFullName((prev) => prev || user?.name || cachedAutofill.name || '');
    setPhone((prev) => prev || user?.phone || cachedAutofill.phone || '');
    setLocation((prev) => prev || cachedAutofill.address || cachedAutofill.city || '');
    void getClientAuthSession()
      .then((d) => {
        if (d?.authenticated && d.session) {
          setFullName((prev) => prev || d.session?.name || '');
          setPhone((prev) => prev || d.session?.phone || '');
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

      saveAutofillDetails({
        name: fullName,
        phone,
        address: location,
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#02060D]/75 backdrop-blur-md cursor-pointer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="nd-3d-surface w-full max-w-lg rounded-3xl overflow-hidden cursor-default text-[#062B2A]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between p-5 border-b border-[#062B2A]/20 text-[#062B2A] bg-gradient-to-r from-[#F5F8F6] to-white"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0B7268]/15 border border-[#0B7268]/35 text-[#0B7268] flex items-center justify-center shadow-sm">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#062B2A]">
                {isSuccess ? 'Enquiry Sent to Merchant' : `Send Free Enquiry — ${title}`}
              </h3>
              <p className="text-[11px] text-[#546C68]">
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
            className="p-2 text-[#546C68] hover:text-[#062B2A] hover:bg-[#F5F8F6] rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isSuccess ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-blue-50 text-blue-700 rounded-full flex items-center justify-center mx-auto border border-blue-200 shadow-sm">
              <CheckCircle className="w-8 h-8" />
            </div>
            <div>
              <h4 className="text-xl font-bold text-[#062B2A]">Enquiry Sent Successfully!</h4>
              <p className="text-xs text-[#546C68] mt-1">
                Reference:{' '}
                <span className="font-mono font-bold text-[#0B7268]">
                  #{enquiryRef.slice(0, 8).toUpperCase()}
                </span>
              </p>
            </div>

            <div className="bg-[#F5F8F6]/70 rounded-2xl p-4 text-xs text-[#062B2A] text-left space-y-3 border border-[#062B2A]/20">
              <div className="flex items-center gap-2 font-bold text-[#0B7268]">
                <BellRing className="w-4 h-4 shrink-0" />
                <span>Direct Merchant Request Confirmed</span>
              </div>
              <p className="text-xs text-[#062B2A] leading-relaxed">
                Thank you, <strong className="font-bold">{fullName}</strong>. We have shared your callback
                request directly with <strong className="font-bold">{provider}</strong>. A verified representative
                will contact you shortly.
              </p>
              <div className="bg-white p-3.5 rounded-xl text-[11px] text-[#062B2A] border border-[#062B2A]/15 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#546C68] block">Contact Number</span>
                  <span className="font-semibold">{phone}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#546C68] block">Preferred Callback</span>
                  <span className="font-semibold">{preferredTime}</span>
                </div>
                {location && (
                  <div className="sm:col-span-2">
                    <span className="text-[10px] uppercase font-bold text-[#546C68] block">Locality / Area</span>
                    <span className="font-semibold">{location}</span>
                  </div>
                )}
              </div>
              <p className="text-[11px] text-blue-800 pt-0.5 font-semibold">
                ✓ ₹0 platform fee. You can track merchant updates anytime under My Enquiries.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onClose();
                }}
                className="nd-3d-btn flex-1 py-3 rounded-xl font-bold text-xs cursor-pointer"
              >
                Done &amp; Return
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirm} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#F5F8F6]/60 border border-[#062B2A]/20">
              {service?.image ? (
                <img
                  src={service.image}
                  alt={title}
                  className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#062B2A]/20"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-[#F5F8F6] border border-[#062B2A]/20 text-[#062B2A] font-bold flex items-center justify-center shrink-0">
                  {title.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="text-[10px] font-bold text-[#062B2A] uppercase tracking-wider">{cat}</div>
                <div className="text-sm font-bold text-[#062B2A] truncate">{title}</div>
                <div className="text-xs text-[#546C68]">{provider}</div>
              </div>
              <span className="glass-badge px-2.5 py-1 text-[10px] font-bold rounded-full shrink-0">
                100% Free
              </span>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#062B2A] mb-1">Your Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#062B2A]/20 rounded-xl focus:border-[#0B7268] outline-none text-[#062B2A] font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#062B2A] mb-1">Your Mobile Phone *</label>
                  <input
                    type="tel"
                    inputMode="tel"
                    required
                    minLength={10}
                    maxLength={16}
                    pattern="[\+\d\s\-()]{10,16}"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/[^\d+\s\-()]/g, ''))}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#062B2A]/20 rounded-xl focus:border-[#0B7268] outline-none text-[#062B2A] font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#062B2A] mb-1">Your Neighbourhood / Address</label>
                <input
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Nidamanuru, Ramavarapadu or Vijayawada"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#062B2A]/20 rounded-xl focus:border-[#0B7268] outline-none text-[#062B2A] font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#062B2A] mb-1">
                  Describe Your Issue / Requirement for the Merchant *
                </label>
                <textarea
                  required
                  rows={3}
                  value={clientIssue}
                  onChange={(e) => setClientIssue(e.target.value)}
                  placeholder="e.g. Need Daikin split AC quotation or installation slot in Nidamanuru..."
                  className="w-full px-3 py-2 text-xs bg-white border border-[#062B2A]/20 rounded-xl focus:border-[#0B7268] outline-none text-[#062B2A] font-medium resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#062B2A] mb-1">Preferred Time for Merchant to Call</label>
                <select
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#062B2A]/20 rounded-xl focus:border-[#0B7268] outline-none text-[#062B2A] font-medium"
                >
                  <option>Immediate Callback (Within 15 mins)</option>
                  <option>Today Afternoon (12 PM - 3 PM)</option>
                  <option>Today Evening (5 PM - 8 PM)</option>
                  <option>Tomorrow Morning (9 AM - 12 PM)</option>
                </select>
              </div>
            </div>

            <div className="p-3 bg-[#F5F8F6]/60 rounded-2xl border border-[#062B2A]/20 flex items-center justify-between text-xs text-[#062B2A]">
              <span className="font-medium">Direct Enquiry Fee:</span>
              <span className="font-bold text-[#0B7268] uppercase">100% Free Local Enquiry</span>
            </div>

            {error && (
              <p role="alert" className="rounded-xl border border-blue-200 bg-blue-50 p-2.5 text-xs font-semibold text-blue-800">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="nd-3d-btn w-full py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{saving ? 'Sending Enquiry…' : `Send Enquiry to ${provider}`}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
