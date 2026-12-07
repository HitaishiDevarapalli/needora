'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Save,
  Eye,
  Rocket,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  Palette,
  Layout,
  Image as ImageIcon,
  Globe,
  CheckCircle2,
} from 'lucide-react';
import { DEFAULT_CMS_STATE, type CmsPlatformState } from '@/lib/cmsDefaults';
import NeedoraLogo, { type NeedoraLogoVariant } from '@/components/NeedoraLogo';
import { useCms } from '@/context/CmsContext';

const ALL_LOGO_VARIANTS: { key: NeedoraLogoVariant; label: string; darkBg?: boolean }[] = [
  { key: 'horizontal', label: '1. Main Horizontal Logo' },
  { key: 'compact', label: '2. Compact Logo' },
  { key: 'symbol', label: '3. Standalone Location-Pin Symbol' },
  { key: 'favicon', label: '4. Favicon Badge' },
  { key: 'mobile-icon', label: '5. Mobile App Icon' },
  { key: 'dark', label: '6. Dark-Background Logo', darkBg: true },
  { key: 'white', label: '7. White-Background Logo' },
  { key: 'monochrome', label: '8. Monochrome Logo' },
  { key: 'loading', label: '9. Loading Animation Logo' },
  { key: 'partner', label: '10. Partner Dashboard Logo' },
];

export default function VisualCmsStudio({
  mode,
}: {
  mode: 'cms' | 'homepage-builder' | 'banners' | 'logos' | 'theme' | 'seo';
}) {
  const { refreshCms, applyCmsThemeCss } = useCms();
  const [draft, setDraft] = useState<CmsPlatformState>(DEFAULT_CMS_STATE);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/cms?mode=draft', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (d.cms) setDraft(d.cms);
      })
      .catch(() => {});
  }, []);

  const persist = async (action: 'save_draft' | 'publish' | 'reset') => {
    setSaving(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, state: draft }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Unable to save site content.');
      if (json.draft) setDraft(json.draft);
      if (action === 'publish' || action === 'reset') {
        applyCmsThemeCss(json.published || DEFAULT_CMS_STATE);
        localStorage.setItem('needora_published_cms_v4', JSON.stringify(json.published || DEFAULT_CMS_STATE));
        await refreshCms();
        window.dispatchEvent(new Event('needora_cms_updated'));
      }
      setStatusMessage(
        action === 'publish'
          ? 'Published live! Public website theme, sections, and copy updated immediately.'
          : action === 'reset'
            ? 'Reset to Needora official #101A43 / #FF681E defaults.'
            : 'Draft saved cleanly! Click Preview Live or Publish when ready.'
      );
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Unable to save site content.');
    } finally {
      setSaving(false);
    }
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= draft.sections.length) return;
    const copy = [...draft.sections];
    const [removed] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, removed);
    setDraft({
      ...draft,
      sections: copy.map((s, i) => ({ ...s, order: i + 1 })),
    });
  };

  return (
    <div className="space-y-6">
      {/* Top CMS Action Bar: Draft / Preview / Publish */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="rounded-full bg-[#FF681E]/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#FF681E]">
            Live Visual CMS Engine · Draft / Preview / Publish
          </span>
          <p className="mt-1 text-xs text-slate-300">
            Customize headlines, banners, theme colors, fonts, logos, and section order without modifying code.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => persist('save_draft')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700"
          >
            <Save className="h-3.5 w-3.5" /> Save Draft
          </button>
          <Link
            href="/?cmsPreview=1"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3.5 py-2 text-xs font-bold text-sky-300 hover:bg-sky-500/20"
          >
            <Eye className="h-3.5 w-3.5" /> Preview Draft
          </Link>
          <button
            type="button"
            disabled={saving}
            onClick={() => persist('publish')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#16865C] px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <Rocket className="h-3.5 w-3.5" /> Publish Changes
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => persist('reset')}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-3 py-2 text-xs font-bold text-slate-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs font-bold text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Website Content & Banners */}
      {(mode === 'cms' || mode === 'banners') && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-white">
            <ImageIcon className="h-4 w-4 text-[#FF681E]" /> Hero Copy, Promotional Banners &amp; Footer Content
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-400">Main Hero Headline</label>
              <input
                value={draft.heroHeadline}
                onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-400">Hero Primary CTA Button</label>
              <input
                value={draft.heroCtaLabel}
                onChange={(e) => setDraft({ ...draft, heroCtaLabel: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2.5 text-sm text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase text-slate-400">Hero Subheading Description</label>
            <textarea
              rows={2}
              value={draft.heroDescription}
              onChange={(e) => setDraft({ ...draft, heroDescription: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 p-3 text-xs text-white"
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-400">Global Promo Banner Text</label>
              <input
                value={draft.promoBannerText}
                onChange={(e) => setDraft({ ...draft, promoBannerText: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-400">Footer Brand Tagline</label>
              <input
                value={draft.footerTagline}
                onChange={(e) => setDraft({ ...draft, footerTagline: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs text-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* Homepage Section Builder */}
      {(mode === 'homepage-builder' || mode === 'cms') && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-white">
            <Layout className="h-4 w-4 text-[#FF681E]" /> Homepage Section Order &amp; Visibility Builder
          </h3>
          <div className="space-y-2">
            {draft.sections.map((sec, idx) => (
              <div
                key={sec.key}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-bold text-slate-400">#{idx + 1}</span>
                  <div>
                    <p className="text-xs font-bold text-white">{sec.title}</p>
                    <p className="text-[11px] text-slate-400">{sec.subtitle}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => moveSection(idx, -1)}
                    className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800"
                    title="Move Up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveSection(idx, 1)}
                    className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800"
                    title="Move Down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        sections: draft.sections.map((s, i) =>
                          i === idx ? { ...s, enabled: !s.enabled } : s
                        ),
                      })
                    }
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-bold ${
                      sec.enabled ? 'bg-[#16865C] text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {sec.enabled ? 'Enabled' : 'Hidden'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Theme Colors & Typography */}
      {(mode === 'theme' || mode === 'cms') && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-white">
            <Palette className="h-4 w-4 text-[#FF681E]" /> Brand Colours &amp; Typography System
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { key: 'primaryNavy', label: 'Primary Navy' },
              { key: 'secondaryNavy', label: 'Secondary Navy' },
              { key: 'brandOrange', label: 'Brand Orange' },
              { key: 'orangeHover', label: 'Orange Hover' },
            ].map((field) => (
              <div key={field.key} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                <label className="block text-[11px] font-bold text-slate-400">{field.label}</label>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="color"
                    value={draft.theme[field.key as keyof typeof draft.theme]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        theme: { ...draft.theme, [field.key]: e.target.value },
                      })
                    }
                    className="h-8 w-10 rounded border-0 bg-transparent cursor-pointer"
                  />
                  <span className="font-mono text-xs text-white">
                    {draft.theme[field.key as keyof typeof draft.theme]}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All 10 Official Brand Logo Variations */}
      {mode === 'logos' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-4">
          <h3 className="text-sm font-extrabold text-white">
            Official Needora Brand Logo Suite (10 Variations — Vector SVG with Orange Pin-in-O)
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ALL_LOGO_VARIANTS.map((v) => (
              <div
                key={v.key}
                className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
                  v.darkBg ? 'border-slate-700 bg-[#101A43]' : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-center py-3">
                  <NeedoraLogo variant={v.key} size="md" />
                </div>
                <p className={`text-[11px] font-bold text-center ${v.darkBg ? 'text-slate-300' : 'text-[#70778A]'}`}>
                  {v.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {mode === 'seo' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6 space-y-3 text-xs text-slate-300">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-white">
            <Globe className="h-4 w-4 text-[#FF681E]" /> Route SEO Metadata Manager
          </h3>
          <p>
            Configure OpenGraph titles, meta descriptions, and structured JSON-LD across <code className="text-sky-300">/</code>,{' '}
            <code className="text-sky-300">/shops</code>, <code className="text-sky-300">/products</code>, <code className="text-sky-300">/services</code>, and <code className="text-sky-300">/videos</code>.
          </p>
        </div>
      )}
    </div>
  );
}
