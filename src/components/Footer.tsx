'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Instagram, Loader2, Mail, MapPin } from 'lucide-react';
import FooterWave from './FooterWave';
import LiquidCursor from './home/LiquidCursor';
import NeedoraLogo from './NeedoraLogo';
import { HOME_CATEGORIES } from './home/categories';
import styles from './Footer.module.css';

const mapUrl = 'https://www.openstreetmap.org/search?query=Nidamanuru%2C%20Vijayawada';

const COLUMNS: Array<{ title: string; links: Array<[string, string]> }> = [
  { title: 'Company', links: [['About Needora', '/about'], ['How it works', '/how-it-works'], ['Get the app', '/get-app'], ['News', '/news'], ['Blog', '/blog'], ['Events', '/events']] },
  { title: 'For businesses', links: [['Register your business', '/sell'], ['Business dashboard', '/business']] },
  { title: 'Support', links: [['Help centre', '/help'], ['Questions and answers', '/faq'], ['Contact us', '/contact'], ['My enquiries', '/enquiries'], ['Post a requirement', '/create'], ['Find jobs', '/jobs']] },
  { title: 'Policies', links: [['Privacy', '/privacy'], ['Terms', '/terms'], ['Refunds', '/refund-policy'], ['Photo credits', '/photo-credits']] },
];

export default function Footer({ liquid = false }: { /** Liquid that follows the cursor; only the home page has it. */ liquid?: boolean }) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const subscribe = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'We couldn’t add you just now. Please try again.');
      setSaved(true);
      setEmail('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <footer className={styles.footer}>
      {liquid && <LiquidCursor />}
      <FooterWave />
      <div className={styles.ground}>
      <div className={styles.inner}>
        <div className={styles.top}>
          <div>
            <Link href="/" aria-label="Needora home"><NeedoraLogo size="lg" dark /></Link>
            <address>
              <a href="mailto:support@needora.in"><Mail size={17} /> support@needora.in</a>
              <a href={mapUrl} target="_blank" rel="noreferrer"><MapPin size={17} /> Nidamanuru, Vijayawada, Andhra Pradesh</a>
              <a href="https://www.instagram.com/needora.in" target="_blank" rel="noreferrer"><Instagram size={17} /> @needora.in</a>
            </address>
          </div>
          <div className={styles.newsletter}>
            <h2>New shops near you, by email</h2>
            {saved ? (
              <p role="status"><Check size={17} /> You’re on the list.</p>
            ) : (
              <form onSubmit={subscribe}>
                <input type="email" required maxLength={254} autoComplete="email" aria-label="Email address" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} />
                <button disabled={busy}>
                  {busy ? <Loader2 size={17} className="animate-spin" /> : <ArrowRight size={18} />} Subscribe
                </button>
              </form>
            )}
            {error && <p role="alert">{error}</p>}
          </div>
        </div>
        <div className={styles.columns}>
          <nav aria-label="Categories" className={styles.categories}>
            <h2>Categories</h2>
            <ul>{HOME_CATEGORIES.map((c) => <li key={c.kind}><Link href={c.href}>{c.name}</Link></li>)}</ul>
          </nav>
          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2>{column.title}</h2>
              <ul>{column.links.map(([label, href]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
        <p className={styles.legal}>© {new Date().getFullYear()} Needora</p>
      </div>
      </div>
    </footer>
  );
}
