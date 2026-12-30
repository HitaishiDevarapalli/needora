'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { DEFAULT_CMS_STATE, type CmsPlatformState } from '@/lib/cmsDefaults';

interface CmsContextValue {
  cms: CmsPlatformState;
  isPreviewMode: boolean;
  refreshCms: () => Promise<void>;
  applyCmsThemeCss: (state: CmsPlatformState) => void;
}

const CmsContext = createContext<CmsContextValue>({
  cms: DEFAULT_CMS_STATE,
  isPreviewMode: false,
  refreshCms: async () => {},
  applyCmsThemeCss: () => {},
});

/** Whole themes that earlier releases saved as their default. Nobody picked them, so they follow the current brand. */
const PREVIOUS_DEFAULT_THEMES = [
  ['#101a43', '#18275b', '#ff681e', '#f15a16'],
  ['#0b1830', '#18275b', '#2563eb', '#1d4ed8'],
  ['#0b1120', '#111827', '#635bff', '#4f46e5'],
];

export function CmsProvider({ children }: { children: React.ReactNode }) {
  const [cms, setCms] = useState<CmsPlatformState>(DEFAULT_CMS_STATE);
  const [isPreviewMode, setIsPreviewMode] = useState(false);

  const applyCmsThemeCss = (state: CmsPlatformState) => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const saved = state?.theme;
    const colors = [saved?.primaryNavy, saved?.secondaryNavy, saved?.brandOrange, saved?.orangeHover];
    const outdated = PREVIOUS_DEFAULT_THEMES.some((set) => set.every((color, i) => color === colors[i]?.toLowerCase()));
    const t = outdated ? undefined : saved;
    root.style.setProperty('--nd-midnight', t?.primaryNavy || '#062B2A');
    root.style.setProperty('--nd-navy-surface', t?.secondaryNavy || '#0A3B39');
    root.style.setProperty('--nd-electric', t?.brandOrange || '#0B7268');
    root.style.setProperty('--nd-deep-indigo', t?.orangeHover || '#095A54');
  };

  const refreshCms = async () => {
    try {
      const urlParams =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      const preview = urlParams?.get('cmsPreview') === '1';
      setIsPreviewMode(preview);

      const res = await fetch(`/api/cms?mode=${preview ? 'draft' : 'published'}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const json = await res.json();
        if (json.cms) {
          setCms(json.cms);
          applyCmsThemeCss(json.cms);
        }
      }
    } catch {
      // Keep showing what is already on the page.
    }
  };

  useEffect(() => {
    refreshCms();
    const onCmsChanged = () => {
      refreshCms();
    };
    window.addEventListener('needora_cms_updated', onCmsChanged);
    const visibleRefresh=()=>{if(document.visibilityState==='visible')void refreshCms();};
    const timer=setInterval(visibleRefresh,300000);
    window.addEventListener('focus',visibleRefresh);
    return () => {clearInterval(timer);window.removeEventListener('needora_cms_updated', onCmsChanged);window.removeEventListener('focus',visibleRefresh);};
  }, []);

  return (
    <CmsContext.Provider value={{ cms, isPreviewMode, refreshCms, applyCmsThemeCss }}>
      {children}
    </CmsContext.Provider>
  );
}

export function useCms() {
  return useContext(CmsContext);
}
