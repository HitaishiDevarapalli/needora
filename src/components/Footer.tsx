'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [newsletterError, setNewsletterError] = useState('');
  const currentYear = new Date().getFullYear();

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterError('');
    if (!email.trim()) return;
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNewsletterError(json.error || 'Please enter a valid email.');
        return;
      }
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 3500);
    } catch {
      setNewsletterError('Unable to subscribe right now. Please try again.');
    }
  };

  return (
    <footer className="relative bg-navy-900 text-slate-300 pt-14 pb-8 overflow-hidden">
      {/* Subtle architectural city wireframe illustration in bottom-right matching reference */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute right-2 bottom-6 w-56 h-36 text-white/[0.06]"
        viewBox="0 0 240 150"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      >
        <path d="M10 140 V90 H35 V60 H58 V140 M65 140 V42 L85 20 L105 42 V140 M112 140 V72 H148 V140 M155 140 V30 L175 10 L195 30 V140 M202 140 V82 H230 V140" />
        <path d="M74 60 H96 M74 82 H96 M164 52 H186 M164 76 H186 M122 92 H138" />
      </svg>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-10 border-b border-white/10">
          {/* Brand Column matching Reference */}
          <div className="lg:col-span-3 space-y-4">
            <Link href="/" className="inline-flex items-center">
              <NeedoraLogo variant="dark" size="md" />
            </Link>
            <p className="text-xs text-slate-300/90 leading-relaxed">
              Discover Local. Connect Smarter.
            </p>

            {/* Social Icons */}
            <div className="flex items-center gap-2.5 pt-1 text-slate-300">
              <a
                href="https://www.instagram.com/needora.in"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Needora on Instagram"
                className="p-2 rounded-full bg-white/10 hover:bg-brand-500 hover:text-white transition-colors"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>
              <a
                href="https://www.youtube.com/@needora"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Needora on YouTube"
                className="p-2 rounded-full bg-white/10 hover:bg-brand-500 hover:text-white transition-colors"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
              <a
                href="https://x.com/needora_in"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Needora on X"
                className="p-2 rounded-full bg-white/10 hover:bg-brand-500 hover:text-white transition-colors"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://www.linkedin.com/company/needora"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Needora on LinkedIn"
                className="p-2 rounded-full bg-white/10 hover:bg-brand-500 hover:text-white transition-colors"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M4.98 3.5c0 1.381-1.11 2.5-2.48 2.5s-2.48-1.119-2.48-2.5c0-1.38 1.11-2.5 2.48-2.5s2.48 1.12 2.48 2.5zm.02 4.5h-5v16h5v-16zm7.982 0h-4.968v16h4.969v-8.399c0-4.67 6.029-5.052 6.029 0v8.399h4.988v-10.131c0-7.88-8.922-7.593-11.018-3.714v-2.155z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Column 1: Explore */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3.5">
              Explore
            </h4>
            <ul className="space-y-2 text-xs text-slate-300">
              <li>
                <Link href="/explore" className="hover:text-brand-400 transition-colors">
                  Explore
                </Link>
              </li>
              <li>
                <Link href="/shops" className="hover:text-brand-400 transition-colors">
                  Shops
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-brand-400 transition-colors">
                  Products
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-brand-400 transition-colors">
                  Services
                </Link>
              </li>
              <li>
                <Link href="/videos" className="hover:text-brand-400 transition-colors">
                  Reels
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Company & Partners */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3.5">
              For Partners
            </h4>
            <ul className="space-y-2 text-xs text-slate-300">
              <li>
                <Link href="/about" className="hover:text-brand-400 transition-colors">
                  About Needora
                </Link>
              </li>
              <li>
                <Link href="/listing" className="hover:text-brand-400 transition-colors">
                  Become a Partner
                </Link>
              </li>
              <li>
                <Link href="/merchant" className="hover:text-brand-400 transition-colors">
                  Merchant Portal
                </Link>
              </li>
              <li>
                <Link href="/events" className="hover:text-brand-400 transition-colors">
                  Local Events
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('needora_open_dora'))}
                  className="hover:text-brand-400 transition-colors cursor-pointer"
                >
                  Dora AI Assistant
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Support & Legal */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3.5">
              Support
            </h4>
            <ul className="space-y-2 text-xs text-slate-300">
              <li>
                <Link href="/contact" className="hover:text-brand-400 transition-colors">
                  Help Centre
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-brand-400 transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-brand-400 transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Stay Updated matching Reference */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Stay Updated
            </h4>
            <p className="text-xs text-slate-300/90">
              Get the latest local events &amp; merchant drops.
            </p>
            <form
              onSubmit={handleSubscribe}
              className="flex items-center bg-white rounded-full p-1 pl-3.5 shadow-sm"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                aria-label="Email address"
                className="flex-1 bg-transparent text-xs text-navy-900 placeholder:text-slate-400 focus:outline-none min-w-0"
              />
              <button
                type="submit"
                aria-label="Subscribe"
                className="w-8 h-8 rounded-full bg-brand-500 hover:bg-brand-600 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                {subscribed ? <Check className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
            {subscribed && (
              <p className="text-[11px] text-emerald-400 font-medium">
                Subscribed to Needora updates!
              </p>
            )}
            {newsletterError && (
              <p className="text-[11px] text-red-400 font-medium">
                {newsletterError}
              </p>
            )}
          </div>
        </div>

        {/* Bottom Copyright Strip matching Reference */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-400">
          <div>&copy; {currentYear} Needora. All rights reserved.</div>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <span>|</span>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
