'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { Modal } from '../ui/Controls';
import styles from './Home.module.css';

export interface EnquiryTarget {
  businessId: string;
  businessName: string;
  about?: string;
  sample?: boolean;
}

const DRAFT = 'needora_enquiry_draft_v1';

export default function EnquiryDialog({ target, city, onClose }: { target: EnquiryTarget; city: string; onClose: () => void }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'preview' | 'signin'>('idle');
  const [error, setError] = useState('');
  const [message, setMessage] = useState(() => {
    try {
      const draft = JSON.parse(sessionStorage.getItem(DRAFT) || 'null');
      if (draft?.businessId === target.businessId) return String(draft.message);
    } catch {
      // No draft to restore.
    }
    return target.about ? `I’m interested in ${target.about}. Is it available, and what is the price?` : '';
  });

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setState('sending');
    setError('');
    try {
      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: target.businessId,
          requirement: message,
          customerName: form.get('name'),
          customerPhone: form.get('phone'),
          location: city,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        try {
          sessionStorage.setItem(DRAFT, JSON.stringify({ businessId: target.businessId, message }));
        } catch {
          // The visitor can retype the message.
        }
        setState('signin');
        return;
      }
      if (!response.ok) throw new Error(data.error || 'The enquiry could not be sent. Please try again.');
      sessionStorage.removeItem(DRAFT);
      setState(data.previewMode ? 'preview' : 'sent');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The enquiry could not be sent. Please try again.');
      setState('idle');
    }
  };

  return (
    <Modal label={`Enquiry to ${target.businessName}`} onClose={onClose} className={styles.dialog}>
      {state === 'sent' || state === 'preview' ? (
        <div className={styles.dialogDone} role="status">
          <CheckCircle2 size={40} />
          <h2>{state === 'sent' ? 'Enquiry sent' : 'Saved in preview only'}</h2>
          <p>
            {state === 'sent'
              ? `${target.businessName} can now see your message and reply to you.`
              : 'This site is showing sample listings, so no real business was contacted.'}
          </p>
          {state === 'sent' && <Link className="nd-button" href="/my-enquiries">See my enquiries</Link>}
        </div>
      ) : state === 'signin' ? (
        <div className={styles.dialogDone}>
          <h2>Sign in to send this</h2>
          <p>Your message is saved. Businesses reply through your account, so you’ll need to be signed in.</p>
          <Link className="nd-button" href="/login?next=%2F">Sign in</Link>
        </div>
      ) : (
        <form onSubmit={send} className={styles.dialogForm}>
          <h2>Ask {target.businessName}</h2>
          <label>
            What do you need?
            <textarea className="nd-field" required minLength={3} maxLength={2000} rows={4} value={message} onChange={(event) => setMessage(event.target.value)} />
          </label>
          <div>
            <label>
              Your name
              <input className="nd-field" name="name" required minLength={2} maxLength={100} autoComplete="name" />
            </label>
            <label>
              Phone number
              <input className="nd-field" name="phone" type="tel" required minLength={8} maxLength={16} autoComplete="tel" />
            </label>
          </div>
          {error && <p role="alert">{error}</p>}
          <button className="nd-button" disabled={state === 'sending'}>
            {state === 'sending' ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
            {state === 'sending' ? 'Sending' : 'Send enquiry'}
          </button>
          <small>Your name and number are shared only with this business.</small>
        </form>
      )}
    </Modal>
  );
}
