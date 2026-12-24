'use client';

import { useCallback, useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Button, INPUT, Panel, moment } from '@/components/admin/kit';
import type { Ask, Say } from '@/components/admin/AdminRecords';
import type { CmsPlatformState } from '@/lib/cmsDefaults';

const LABEL = 'mb-1.5 block text-sm font-semibold text-[#0C2422]';
/** Only the parts of the home page that can really be switched off. */
const SECTIONS: [string, string, string][] = [
  ['explore_categories', 'Categories', 'Shops, products and services to browse'],
  ['trending_businesses', 'Shops near you', 'Approved shops'],
  ['featured_products', 'Products', 'Newest products in stock'],
  ['local_reels', 'Reels', 'Short videos from shops and service partners'],
  ['trending_offers', 'Offers', 'Offers that are running now'],
  ['become_partner', 'Join as a partner', 'Invitation for shops and service partners'],
];

export default function HomePageEditor({ ask, say }: { ask: Ask; say: Say }) {
  const [state, setState] = useState<CmsPlatformState | null>(null);
  const [saved, setSaved] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const load = useCallback(async () => {
    const response = await fetch('/api/cms?mode=draft', { cache: 'no-store' }).catch(() => null);
    const body = await response?.json().catch(() => null);
    if (!response?.ok) { setError(body?.error || 'We couldn’t load the home page settings.'); return; }
    setError('');
    setState(body.cms);
    setSaved(JSON.stringify(body.cms));
  }, []);
  useEffect(() => { void load(); }, [load]);

  if (error) return <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-[#F3B8B8] bg-[#FEF3F2] px-5 py-4 text-sm font-semibold text-[#912018]">{error}<Button onClick={() => void load()}>Try again</Button></div>;
  if (!state) return <div role="status" aria-label="Loading" className="h-72 animate-pulse rounded-xl bg-[#E3EDE9]" />;

  const changed = JSON.stringify(state) !== saved;
  const send = async (action: 'save_draft' | 'publish' | 'reset') => {
    setBusy(action);
    const response = await fetch('/api/cms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, ...(action === 'reset' ? {} : { state }) }) }).catch(() => null);
    const body = await response?.json().catch(() => null);
    setBusy('');
    if (!response?.ok) {
      say(response?.status === 400 ? 'Check the link: use a page on Needora such as /offers, or a full https:// address.' : body?.error || 'We couldn’t save that. Check your connection and try again.', true);
      return false;
    }
    setState(body.draft);
    setSaved(JSON.stringify(body.draft));
    if (action !== 'save_draft') window.dispatchEvent(new Event('needora_cms_updated'));
    say(action === 'publish' ? 'The home page is updated.' : action === 'reset' ? 'The home page is back to the original.' : 'Draft saved. Visitors don’t see it yet.');
    return true;
  };
  const text = (key: 'headline' | 'description' | 'notice' | 'noticeHref', label: string, max: number, hint: string) => (
    <label className="block">
      <span className={LABEL}>{label}</span>
      <input maxLength={max} value={state.home?.[key] || ''} onChange={(event) => setState({ ...state, home: { ...state.home, [key]: event.target.value } })} className={INPUT} />
      <span className="mt-1 block text-sm text-[#546C68]">{hint}</span>
    </label>
  );

  return (
    <div className="max-w-3xl space-y-5">
      <Panel title="Words at the top">
        <div className="space-y-4 px-5 pb-5">
          {text('headline', 'Headline', 90, 'Leave it empty to use the original headline.')}
          {text('description', 'Text under the headline', 240, 'Leave it empty to use the original text.')}
        </div>
      </Panel>
      <Panel title="Notice bar" note="A thin strip above the menu, for news such as a holiday closure.">
        <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
          {text('notice', 'Notice', 140, 'Leave it empty to hide the bar.')}
          {text('noticeHref', 'Opens', 500, 'Optional. A page such as /offers.')}
        </div>
      </Panel>
      <Panel title="Sections">
        <ul className="divide-y divide-[#E9F0ED] border-t border-[#E9F0ED]">
          {SECTIONS.map(([key, name, detail]) => (
            <li key={key}>
              <label className="flex cursor-pointer items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#F9FBFA]">
                <span><span className="block text-sm font-semibold text-[#0C2422]">{name}</span><span className="block text-sm text-[#546C68]">{detail}</span></span>
                <input
                  type="checkbox" role="switch" className="h-5 w-5 shrink-0 accent-[#0B7268]"
                  checked={state.sections.find((section) => section.key === key)?.enabled !== false}
                  onChange={(event) => setState({ ...state, sections: state.sections.map((section) => (section.key === key ? { ...section, enabled: event.target.checked } : section)) })}
                />
              </label>
            </li>
          ))}
        </ul>
      </Panel>
      <div className="sticky bottom-3 flex flex-wrap items-center gap-2 rounded-xl border border-[#DAE5E1] bg-white p-3 shadow-[0_10px_30px_-16px_rgba(6,43,42,0.4)]">
        <span className="mr-auto px-2 text-sm text-[#546C68]">{changed ? 'Changes not saved yet' : `Saved ${moment(state.updatedAt)}`}</span>
        <Button tone="danger" disabled={Boolean(busy)} onClick={async () => { if (await ask({ title: 'Go back to the original home page?', description: 'Your words and section choices are cleared, and visitors see the original right away.', confirmLabel: 'Reset home page', destructive: true })) await send('reset'); }}>Reset</Button>
        <Button
          disabled={Boolean(busy)} busy={busy === 'save_draft'}
          onClick={async () => {
            // Opened first, while the click still counts, so the browser doesn't block it.
            const tab = window.open('about:blank', '_blank');
            if (await send('save_draft')) { if (tab) tab.location.href = '/?cmsPreview=1'; } else tab?.close();
          }}
        ><ExternalLink className="h-4 w-4" /> Save and preview</Button>
        <Button tone="primary" disabled={Boolean(busy)} busy={busy === 'publish'} onClick={() => void send('publish')}>Publish</Button>
      </div>
    </div>
  );
}
