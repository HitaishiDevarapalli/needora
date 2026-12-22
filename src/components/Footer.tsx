'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import NeedoraLogo from './NeedoraLogo';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const subscribe = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to subscribe.');
      setSaved(true);
      setEmail('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <footer className="premium-footer !pb-0 overflow-hidden">
      <div className="premium-container">
        <div className="footer-grid">
          <div>
            <Link href="/" aria-label="Needora home">
              <NeedoraLogo variant="horizontal" />
            </Link>
            <p>Find shops, products and trusted services in your neighbourhood.</p>
          </div>
          <div>
            <h3>Around the neighbourhood</h3>
            <nav aria-label="Explore Needora">
              <Link href="/shops">Local shops</Link>
              <Link href="/products">Everyday finds</Link>
              <Link href="/services">Local experts</Link>
              <Link href="/locations">OpenStreetMap hub</Link>
              <Link href="/offers">Local offers</Link>
              <Link href="/movies">Movies</Link>
              <Link href="/news">Local news</Link>
              <Link href="/events">What’s happening</Link>
            </nav>
          </div>
          <div>
            <h3>Portals &amp; company</h3>
            <nav aria-label="Needora portals">
              <Link href="/profile">Customer portal</Link>
              <Link href="/retailer">Retailer portal</Link>
              <Link href="/service-partner">Service partner portal</Link>
              <Link href="/admin">Admin console</Link>
              <Link href="/profile/help">Help &amp; support</Link>
            </nav>
          </div>
          <div className="footer-newsletter">
            <h3>The good things, in your inbox.</h3>
            <p>Curated neighbourhood arrivals, local artisan stories, and member offers.</p>
            {saved ? (
              <p role="status" className="inline-flex items-center gap-2 text-[#584632] font-semibold">
                <Check size={16} /> You’re on the list. Thank you.
              </p>
            ) : (
              <form onSubmit={subscribe}>
                <input
                  type="email"
                  required
                  aria-label="Newsletter email address"
                  placeholder="Your email address"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                <button disabled={busy} aria-label="Subscribe to the newsletter">
                  {busy ? <Loader2 size={17} className="animate-spin" /> : <ArrowRight size={19} />}
                </button>
              </form>
            )}
            {error && <p role="alert">{error}</p>}
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Needora. Crafted for local commerce.</span>
          <div>
            <Link href="/about">Our story</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <a href="https://www.instagram.com/needora.in" target="_blank" rel="noreferrer">
              Instagram ↗
            </a>
          </div>
        </div>
      </div>

    </footer>
  );
}
