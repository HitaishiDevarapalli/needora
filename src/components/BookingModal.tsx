'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, CheckCircle, Send } from 'lucide-react';
import styles from './BookingModal.module.css';
import { ServiceItem } from '@/types';
import { saveEnquiry, getCurrentUser } from '@/lib/storage';
import { getClientAuthSession } from '@/lib/auth/clientSessionCache';
import { getStoredAutofill, saveAutofillDetails } from '@/lib/autofill';

const CALL_TIMES = ['As soon as possible', 'Today afternoon', 'Today evening', 'Tomorrow morning'];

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
  const provider = businessName || service?.providerName || providerName || 'the business';
  const cat = service?.category || category || 'General';

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [preferredTime, setPreferredTime] = useState('As soon as possible');
  const [clientIssue, setClientIssue] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [enquiryRef, setEnquiryRef] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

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

  if (!mounted || !isOpen || (!service && !serviceName && !businessName)) return null;

  const picture = service?.image ? (
    <img src={service.image} alt="" className={styles.pic} />
  ) : (
    <span className={styles.pic} aria-hidden="true">{provider.slice(0, 1).toUpperCase()}</span>
  );
  const about = title === 'General Enquiry' ? cat : title;

  return createPortal(
    <div className={styles.back} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={styles.box} role="dialog" aria-modal="true" aria-labelledby="enquiry-title">
        <div className={styles.head}>
          {picture}
          <div>
            <h2 id="enquiry-title">{provider}</h2>
            <p>{isSuccess ? 'Enquiry sent' : `Free enquiry · ${about}`}</p>
          </div>
          <button type="button" aria-label="Close" className={styles.close} onClick={onClose}>
            <X size={22} />
          </button>
        </div>

        {isSuccess ? (
          <div className={styles.done} role="status">
            <CheckCircle size={52} strokeWidth={1.7} />
            <h3>Your enquiry is sent</h3>
            <p>{provider} can now see it and call you back.</p>
            <dl>
              <div><dt>Reference</dt><dd>#{enquiryRef.slice(0, 8).toUpperCase()}</dd></div>
              <div><dt>Your number</dt><dd>{phone}</dd></div>
              <div><dt>Best time to call</dt><dd>{preferredTime}</dd></div>
            </dl>
            <button type="button" className={styles.send} onClick={onClose}>Done</button>
          </div>
        ) : (
          <form onSubmit={handleConfirm} className={styles.form}>
            <div className={styles.fields}>
              <label className={styles.field}>
                What do you need?
                <textarea
                  required
                  rows={3}
                  value={clientIssue}
                  onChange={(e) => setClientIssue(e.target.value)}
                  placeholder="Write the item or service, and how much you need"
                />
              </label>
              <div className={styles.two}>
                <label className={styles.field}>
                  Your name
                  <input type="text" required autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" />
                </label>
                <label className={styles.field}>
                  Mobile number
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    minLength={10}
                    maxLength={16}
                    pattern="[\+\d\s\-\(\)]{10,16}"
                    title="Enter a 10-digit mobile number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/[^\d+\s\-()]/g, ''))}
                    placeholder="98765 43210"
                  />
                </label>
              </div>
              <label className={styles.field}>
                Your area
                <input type="text" required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Area or street" />
              </label>
              <fieldset className={styles.times}>
                <legend>Best time to call you</legend>
                <div>
                  {CALL_TIMES.map((time) => (
                    <label key={time}>
                      <input type="radio" name="call-time" value={time} checked={preferredTime === time} onChange={() => setPreferredTime(time)} />
                      <span>{time}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
            <div className={styles.foot}>
              {error && <p role="alert" className={styles.error}>{error}</p>}
              <button type="submit" disabled={saving} className={styles.send}>
                <Send size={18} aria-hidden="true" />
                {saving ? 'Sending…' : 'Send enquiry'}
              </button>
              <p className={styles.note}>Free. We share your number with {provider} so they can call.</p>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
