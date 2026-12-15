'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import NeedoraLogo from './NeedoraLogo';

const FOOTER_TAGLINES = [
  ['Discover the Good Nearby.', 'Your local world — smarter, easier, closer.'],
  ['Trusted Shops, Zero Commission.', 'Verified stores across Nidamanuru & Vijayawada.'],
  ['Local Experts, Booked in Seconds.', 'Trusted technicians with live arrival slots.'],
  ['Meet Dora, Your City Guide.', 'Instant local answers in EN, తెలుగు & हिंदी.'],
];

export default function Footer() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [taglineIndex, setTaglineIndex] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const timer = window.setInterval(() => {
      setTaglineIndex((prev) => (prev + 1) % FOOTER_TAGLINES.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, []);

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

  const [taglineLead, taglineSub] = FOOTER_TAGLINES[taglineIndex];

  return (
    <footer className="premium-footer !pb-0 overflow-hidden">
      <div className="premium-container">
        <div className="footer-grid">
          <div>
            <Link href="/" aria-label="Needora home">
              <NeedoraLogo variant="horizontal" />
            </Link>
            <p key={taglineIndex} className="min-h-[3.5rem]">
              <span className="font-semibold text-[#000080]">{taglineLead}</span>
              <br />
              {taglineSub}
            </p>
          </div>
          <div>
            <h3>Around the neighbourhood</h3>
            <nav aria-label="Explore Needora">
              <Link href="/shops">Local shops</Link>
              <Link href="/products">Everyday finds</Link>
              <Link href="/services">Local experts</Link>
              <Link href="/locations">Google Maps hub</Link>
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
              <p role="status" className="inline-flex items-center gap-2 text-[#000080] font-semibold">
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

      {/* Seamlessly Submerged Watercolor & Ink Panoramic Footer Drawing on Pure White — Zero Links */}
      <div
        aria-label="Needora neighbourhood commerce watercolor illustration"
        className="relative w-full overflow-hidden bg-white"
      >
        <div className="relative mx-auto w-full max-w-[1260px] overflow-hidden bg-white">
          {/* Top, left, and right pure white fades to submerge seamlessly into #FFFFFF */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-6 bg-gradient-to-b from-white to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-12 bg-gradient-to-r from-white to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-white to-transparent"
          />
          <img
            src="/images/needora-footer-watercolor.jpg"
            alt="Needora connected neighbourhood watercolor sketch featuring café, boutique, Indian skyline, hospital, auto service, and golden location pin"
            referrerPolicy="no-referrer"
            loading="lazy"
            className="block w-full h-[165px] sm:h-[225px] lg:h-[288px] object-cover object-[50%_65%] brightness-[1.03] contrast-[1.04] mix-blend-multiply select-none pointer-events-none"
          />
        </div>
      </div>
    </footer>
  );
}
