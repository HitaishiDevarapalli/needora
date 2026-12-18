'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, Globe, Sparkles, Store } from 'lucide-react';
import {
  getLocalPublishedStorefronts,
  getStorefrontTemplate,
  mergePublishedStorefronts,
  type PublishedAiStorefront,
} from '@/lib/storefrontTemplates';

function getMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return (name.trim().slice(0, 2) || 'ND').toUpperCase();
}

export default function PublishedAiStorefronts() {
  const [storefronts, setStorefronts] = useState<PublishedAiStorefront[]>([]);
  const [loaded, setLoaded] = useState(false);

  const loadStorefronts = useCallback(async () => {
    const local = getLocalPublishedStorefronts();
    try {
      const res = await fetch('/api/storefronts/published', { cache: 'no-store' });
      const data = res.ok ? await res.json() : { storefronts: [] };
      const remote = Array.isArray(data?.storefronts) ? data.storefronts : [];
      setStorefronts(mergePublishedStorefronts(remote, local));
    } catch {
      setStorefronts(local);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    void loadStorefronts();
    const onPublished = () => {
      void loadStorefronts();
    };
    window.addEventListener('needora_storefront_published', onPublished);
    window.addEventListener('storage', onPublished);
    return () => {
      window.removeEventListener('needora_storefront_published', onPublished);
      window.removeEventListener('storage', onPublished);
    };
  }, [loadStorefronts]);

  if (!loaded || storefronts.length === 0) return null;

  return (
    <section
      id="published-storefronts"
      aria-label="Live Published AI Storefronts"
      className="border-b border-[rgba(88,70,50,0.16)] bg-[#FAF5EA] py-14 sm:py-16"
    >
      <div className="premium-container space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#C8792C]">
              <Sparkles className="w-3.5 h-3.5" /> LIVE ON NEEDORA LANDING PAGE
            </span>
            <h2 className="font-serif text-2xl sm:text-[36px] font-semibold leading-tight tracking-tight text-[#584632]">
              Published Partner Storefronts
            </h2>
            <p className="text-sm text-[#6E5A47]">
              Live storefronts created and published using the Needora AI Storefront Builder.
            </p>
          </div>
          <Link
            href="/shops"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#584632] hover:text-[#C8792C] transition-colors shrink-0"
          >
            Browse All Stores <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {storefronts.map((item) => {
            const tpl = getStorefrontTemplate(item.templateId);
            const businessHref = item.slug
              ? `/businesses/${item.slug}`
              : item.retailerId
                ? `/businesses/${item.retailerId}`
                : null;

            return (
              <article
                key={item.id}
                style={{
                  backgroundColor: tpl.surfaceBg,
                  borderColor: tpl.borderColor,
                }}
                className="rounded-3xl border overflow-hidden shadow-[0_14px_34px_-22px_rgba(88,70,50,0.2)] flex flex-col justify-between transition-all hover:-translate-y-1"
              >
                <div>
                  {/* Template Header Band */}
                  <div
                    style={{
                      backgroundColor: tpl.bannerBg,
                      borderBottom: `1px solid ${tpl.borderColor}`,
                    }}
                    className="px-5 py-4 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {item.logoUrl ? (
                        <img
                          src={item.logoUrl}
                          alt={item.shopName}
                          className="h-11 w-11 rounded-xl object-contain bg-white border border-black/10 p-1 shrink-0"
                        />
                      ) : (
                        <span
                          style={{ backgroundColor: tpl.accentColor, color: tpl.accentText }}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-serif text-sm font-bold shadow-xs"
                        >
                          {getMonogram(item.shopName)}
                        </span>
                      )}
                      <div className="min-w-0">
                        <h3
                          style={{ color: tpl.textPrimary }}
                          className="font-serif text-base font-bold truncate"
                        >
                          {item.shopName}
                        </h3>
                        <p style={{ color: tpl.textMuted }} className="text-[11px] font-medium truncate">
                          {item.category || 'Local Store'}
                          {item.city ? ` · ${item.city}` : ''}
                        </p>
                      </div>
                    </div>

                    <span
                      style={{ backgroundColor: tpl.badgeBg, color: tpl.badgeTextColor }}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold shrink-0"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {tpl.badgeText}
                    </span>
                  </div>

                  {/* Description & Uploaded Items */}
                  <div className="p-5 space-y-4">
                    <p style={{ color: tpl.textPrimary }} className="text-xs sm:text-[13px] leading-relaxed font-medium">
                      {item.description || 'Verified local storefront built on Needora.'}
                    </p>

                    {item.products && item.products.length > 0 && (
                      <div className="grid grid-cols-3 gap-2">
                        {item.products.slice(0, 3).map((prod, idx) => (
                          <div
                            key={`${prod.name}-${idx}`}
                            style={{
                              backgroundColor: tpl.cardBg,
                              borderColor: tpl.borderColor,
                            }}
                            className="rounded-xl border p-2 text-left"
                          >
                            {prod.image ? (
                              <div className="h-12 w-full rounded-lg overflow-hidden mb-1.5 bg-black/5">
                                <img
                                  src={prod.image}
                                  alt={prod.name}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ) : (
                              <div
                                style={{ backgroundColor: tpl.pillBg, color: tpl.accentColor }}
                                className="h-9 w-full rounded-lg mb-1.5 flex items-center justify-center text-[10px] font-bold"
                              >
                                {getMonogram(prod.name)}
                              </div>
                            )}
                            <p style={{ color: tpl.textPrimary }} className="truncate text-[10px] font-bold">
                              {prod.name}
                            </p>
                            {prod.price && (
                              <p style={{ color: tpl.accentColor }} className="text-[10px] font-extrabold">
                                {prod.price}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div
                  style={{ borderTop: `1px solid ${tpl.borderColor}`, backgroundColor: tpl.cardBg }}
                  className="px-5 py-3 flex flex-wrap items-center justify-between gap-2"
                >
                  {item.websiteUrl ? (
                    <a
                      href={item.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: tpl.accentColor }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold hover:underline truncate max-w-[170px]"
                    >
                      <Globe className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {item.websiteUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '')}
                      </span>
                    </a>
                  ) : (
                    <span style={{ color: tpl.textMuted }} className="text-[11px] font-medium">
                      Template: {tpl.name}
                    </span>
                  )}

                  {businessHref ? (
                    <Link
                      href={businessHref}
                      style={{ backgroundColor: tpl.accentColor, color: tpl.accentText }}
                      className="inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-opacity hover:opacity-90"
                    >
                      <Store className="w-3 h-3" />
                      <span>Visit Store</span>
                    </Link>
                  ) : (
                    <Link
                      href="/partner/retailer"
                      style={{ backgroundColor: tpl.accentColor, color: tpl.accentText }}
                      className="inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-opacity hover:opacity-90"
                    >
                      <span>Claim Store</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
