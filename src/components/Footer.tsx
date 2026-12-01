'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Globe } from 'lucide-react';
import {
  DEFAULT_LANGUAGE,
  SupportedLanguage,
  getStoredLanguage,
  setStoredLanguage,
} from '@/lib/preferences';

export default function Footer() {
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguage>(DEFAULT_LANGUAGE);
  const currentYear = new Date().getFullYear();

  useEffect(() => {
    setSelectedLanguage(getStoredLanguage());
    const handleLangUpdate = (e: Event) => {
      const custom = e as CustomEvent<SupportedLanguage>;
      setSelectedLanguage(custom.detail || getStoredLanguage());
    };
    window.addEventListener('needora_language_change', handleLangUpdate);
    return () => window.removeEventListener('needora_language_change', handleLangUpdate);
  }, []);

  const handleLanguageChange = (lang: SupportedLanguage) => {
    setSelectedLanguage(lang);
    setStoredLanguage(lang);
  };

  return (
    <footer className="bg-slate-900 text-slate-300 pt-12 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 pb-10 border-b border-slate-800">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center shadow-sm">
                <span className="text-white font-bold text-lg tracking-tight">N</span>
              </div>
              <span className="text-xl font-bold tracking-tight text-white">Needora</span>
            </Link>
            <p className="text-xs text-slate-400 leading-relaxed">
              Hyperlocal business discovery and direct enquiry platform connecting neighborhood shops, service providers, and residents with zero fees.
            </p>

            {/* Social Links */}
            <div className="flex items-center gap-3 pt-1 text-slate-400">
              <a
                href="https://www.instagram.com/needora.in"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Needora on Instagram"
                className="p-2 rounded-lg bg-slate-800 hover:bg-brand-600 hover:text-white transition-colors"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>
              <a
                href="https://www.facebook.com/needora.in"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Needora on Facebook"
                className="p-2 rounded-lg bg-slate-800 hover:bg-brand-600 hover:text-white transition-colors"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z" />
                </svg>
              </a>
              <a
                href="https://x.com/needora_in"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Needora on X"
                className="p-2 rounded-lg bg-slate-800 hover:bg-brand-600 hover:text-white transition-colors"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://www.youtube.com/@needora"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Needora on YouTube"
                className="p-2 rounded-lg bg-slate-800 hover:bg-brand-600 hover:text-white transition-colors"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
              <a
                href="https://www.linkedin.com/company/needora"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Needora on LinkedIn"
                className="p-2 rounded-lg bg-slate-800 hover:bg-brand-600 hover:text-white transition-colors"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M4.98 3.5c0 1.381-1.11 2.5-2.48 2.5s-2.48-1.119-2.48-2.5c0-1.38 1.11-2.5 2.48-2.5s2.48 1.12 2.48 2.5zm.02 4.5h-5v16h5v-16zm7.982 0h-4.968v16h4.969v-8.399c0-4.67 6.029-5.052 6.029 0v8.399h4.988v-10.131c0-7.88-8.922-7.593-11.018-3.714v-2.155z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Explore */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              Explore
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link href="/explore" className="hover:text-white transition-colors">
                  Explore Community
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-white transition-colors">
                  Popular Services
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-white transition-colors">
                  All Categories
                </Link>
              </li>
              <li>
                <Link href="/my-enquiries" className="hover:text-white transition-colors">
                  My Enquiries
                </Link>
              </li>
              <li>
                <Link href="/dora" className="hover:text-white text-brand-300 transition-colors">
                  Ask Dora AI
                </Link>
              </li>
            </ul>
          </div>

          {/* For Businesses */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
              For Business
            </h4>
            <ul className="space-y-2.5 text-xs">
              <li>
                <Link href="/listing" className="hover:text-white text-accent-400 font-semibold transition-colors">
                  Free Business Listing
                </Link>
              </li>
              <li>
                <Link href="/advertise" className="hover:text-white transition-colors">
                  Advertise on Needora
                </Link>
              </li>
              <li>
                <Link href="/merchant" className="hover:text-white transition-colors">
                  Merchant Portal
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Help &amp; Support
                </Link>
              </li>
            </ul>
          </div>

          {/* App Store Links & Language */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Get the App &amp; Language
            </h4>

            <div className="flex flex-col gap-2.5">
              <a
                href="https://play.google.com/store/apps"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white transition-colors"
              >
                <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M3.609 1.814L13.793 12 3.61 22.186c-.347-.318-.61-.798-.61-1.396V3.21c0-.598.263-1.078.61-1.396zM15.207 13.414l2.766 2.766-12.75 7.37c-.36.208-.737.242-1.05.132l11.034-10.268zm0-2.828L4.173.318C4.486.208 4.863.242 5.223.45l12.75 7.37-2.766 2.766zm1.414 1.414l3.757 2.174c1.096.634 1.096 1.674 0 2.308l-3.757 2.174-2.121-2.121 2.121-2.535z" />
                </svg>
                <span className="text-xs font-semibold">Google Play</span>
              </a>

              <a
                href="https://www.apple.com/in/app-store/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white transition-colors"
              >
                <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.63-.78 1.06-1.87.94-2.97-1 .04-2.14.65-2.81 1.43-.59.68-1.11 1.77-.97 2.83 1.11.09 2.22-.52 2.84-1.29z" />
                </svg>
                <span className="text-xs font-semibold">App Store</span>
              </a>
            </div>

            {/* Language Selector */}
            <div className="pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-400 mb-1.5">
                <Globe className="w-3.5 h-3.5 text-brand-400" />
                <span>Language</span>
              </label>
              <select
                value={selectedLanguage}
                onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
                aria-label="Select Language"
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs font-medium text-white focus:outline-none focus:border-brand-500 cursor-pointer"
              >
                <option value="English">English</option>
                <option value="తెలుగు">తెలుగు (Telugu)</option>
                <option value="हिंदी">हिंदी (Hindi)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Strip */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>© {currentYear} Needora. All rights reserved.</div>
          <div className="text-[11px] text-slate-400 text-center sm:text-right">
            Needora connects customers and local merchants directly with zero middleman fees.
          </div>
        </div>
      </div>
    </footer>
  );
}
