'use client';

import { TOP_PRICE } from '@/lib/topPrice';
import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, Plus, ScanText, Trash2 } from 'lucide-react';
import { CARD_NAME, MAX_CARD_ITEMS, MAX_CARD_PHOTOS, cardKindFor, priceCardSchema, type PriceCard } from '@/lib/priceCard';
import type { ListItem } from '@/lib/catalog/itemList';
import PhotoSet from './PhotoSet';
import { shrink } from './QuickAdd';
import { useExtras } from './useExtras';

interface Row { key: number; name: string; price: string; note: string }
interface Section { key: number; title: string; items: Row[] }
interface Draft { kind: PriceCard['kind']; photos: string[]; sections: Section[] }

const box = 'min-h-11 w-full rounded-lg border border-[#CFDDD8] bg-white px-3 text-base outline-none focus:border-[#0B7268] focus:ring-2 focus:ring-[#0B7268]/20';
const light = 'inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#CFDDD8] bg-white px-4 font-semibold hover:border-[#0B7268] disabled:opacity-60';
let lastKey = 0;
/** Cards being typed, so opening another section loses nothing. */
const unsaved = new Map<string, Draft>();
const row = (item?: Partial<ListItem> & { note?: string }): Row => ({ key: ++lastKey, name: item?.name || '', price: item?.price ? String(item.price) : '', note: item?.note || '' });
const section = (title = '', items: Row[] = [row()]): Section => ({ key: ++lastKey, title, items });

/** A hotel's menu card or anyone's rate card: photos of the printed one, a typed list, or both. */
export default function PriceCardEditor({ kind: half, onSaved }: { kind: 'retailer' | 'provider'; onSaved: (message: string) => void }) {
  const { profile, error, save } = useExtras(half);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const [reads, setReads] = useState(false);
  const photo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!profile) return;
    const left = unsaved.get(profile.id);
    if (left) { setDraft(left); setDirty(true); return; }
    const saved = priceCardSchema.safeParse(profile.price_card);
    setDraft(saved.success
      ? { ...saved.data, sections: saved.data.sections.map((part) => section(part.title, part.items.map((item) => row(item)))) }
      : { kind: cardKindFor(profile.primary_category), photos: [], sections: [] });
  }, [profile]);
  useEffect(() => {
    let live = true;
    void fetch('/api/business/read-list').then((response) => response.json()).then((body) => live && setReads(Boolean(body.photo))).catch(() => null);
    return () => { live = false; };
  }, []);
  useEffect(() => { if (dirty && draft && profile) unsaved.set(profile.id, draft); }, [dirty, draft, profile]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  if (error) return <p role="alert" className="font-semibold text-[#B42318]">{error}</p>;
  if (!draft) return <p role="status">Loading your card…</p>;

  const cardName = CARD_NAME[draft.kind].toLowerCase();
  const count = draft.sections.reduce((sum, part) => sum + part.items.length, 0);
  const change = (patch: Partial<Draft>) => { setDraft((now) => now && { ...now, ...patch }); setDirty(true); setProblem(''); };
  const changeSection = (key: number, patch: Partial<Section>) => change({ sections: draft.sections.map((part) => (part.key === key ? { ...part, ...patch } : part)) });
  const changeRow = (part: Section, key: number, patch: Partial<Row>) => changeSection(part.key, { items: part.items.map((item) => (item.key === key ? { ...item, ...patch } : item)) });

  const readPhoto = async (file: File) => {
    setBusy('Reading the photo…');
    setProblem('');
    try {
      const image = await shrink(file).catch(() => { throw new Error('This picture can’t be opened. Try a JPG or PNG photo.'); });
      const response = await fetch('/api/business/read-list', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image }) });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.error || 'We couldn’t read this photo. Try again, or type the list.');
      const found = (body.items as ListItem[]).slice(0, MAX_CARD_ITEMS - count);
      if (!found.length) throw new Error('There is no room for more items.');
      setDraft((now) => now && { ...now, sections: [...now.sections, section('', found.map((item) => row(item)))] });
      setDirty(true);
    } catch (failure) {
      setProblem(failure instanceof Error ? failure.message : 'We couldn’t read this photo.');
    } finally { setBusy(''); }
  };

  const submit = async () => {
    const sections = draft.sections.map((part) => ({
      title: part.title.trim(),
      items: part.items.filter((item) => item.name.trim() || item.price.trim()).map((item) => ({ name: item.name.trim(), price: item.price.trim() ? Number(item.price) : null, note: item.note.trim() })),
    })).filter((part) => part.items.length);
    const items = sections.flatMap((part) => part.items);
    const unnamed = items.find((item) => !item.name);
    if (unnamed) return setProblem(`Add a name for the item priced ₹${unnamed.price}.`);
    const wrong = items.find((item) => item.price !== null && !(item.price > 0 && item.price <= TOP_PRICE));
    if (wrong) return setProblem(`Check the price of “${wrong.name}”. Leave it empty if it changes.`);
    setBusy('Saving…');
    const failed = await save({ card: { kind: draft.kind, photos: draft.photos, sections } });
    setBusy('');
    if (failed) return setProblem(failed);
    setDirty(false);
    unsaved.delete(profile!.id);
    setProblem('');
    onSaved(items.length || draft.photos.length ? `Your ${cardName} is on your page.` : `Your ${cardName} is empty, so it isn’t shown.`);
  };

  return (
    <section>
      <h2 className="text-xl font-bold">{CARD_NAME[draft.kind]}</h2>
      <p className="mt-1 text-[15px] text-[#546C68]">Add photos of your printed card, type the items, or do both. Customers see it on your page. They can’t order from it, so add things to sell under {half === 'retailer' ? 'Products' : 'Services'}.</p>
      <div role="group" aria-label="Name of the card" className="mt-4 inline-flex rounded-xl bg-[#E3F1EC] p-1">
        {(['menu', 'rate'] as const).map((id) => (
          <button key={id} type="button" aria-pressed={draft.kind === id} onClick={() => change({ kind: id })} className={`min-h-11 rounded-lg px-5 font-semibold ${draft.kind === id ? 'bg-white text-[#0C2422] shadow-sm' : 'text-[#546C68] hover:text-[#0C2422]'}`}>{CARD_NAME[id]}</button>
        ))}
      </div>

      <h3 className="mb-3 mt-7 text-lg font-bold">Photos of the card</h3>
      <PhotoSet photos={draft.photos} most={MAX_CARD_PHOTOS} name="Card photo" whole disabled={Boolean(busy)} onChange={(photos) => change({ photos })} />

      <h3 className="mt-9 text-lg font-bold">Items and prices</h3>
      <p className="mb-4 mt-1 text-[15px] text-[#546C68]">Leave a price empty if it changes. Customers then see “Ask”.</p>
      <div className="space-y-6">
        {draft.sections.map((part) => (
          <fieldset key={part.key} className="rounded-2xl border border-[#DAE5E1] p-3 sm:p-5">
            <legend className="sr-only">{part.title || 'Section'}</legend>
            <div className="flex gap-2">
              <input aria-label="Section name" placeholder={draft.kind === 'menu' ? 'Section, such as Tiffins (optional)' : 'Section, such as Repairs (optional)'} maxLength={80} value={part.title} onChange={(event) => changeSection(part.key, { title: event.target.value })} className={`${box} font-semibold`} />
              <button type="button" aria-label={`Remove section ${part.title}`} onClick={() => { if (part.items.filter((item) => item.name.trim()).length < 2 || window.confirm(`Remove this section and its ${part.items.length} items?`)) change({ sections: draft.sections.filter((other) => other.key !== part.key) }); }} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-[#546C68] hover:bg-[#FDECEA] hover:text-[#B42318]"><Trash2 className="h-5 w-5" aria-hidden="true" /></button>
            </div>
            <ul className="mt-3 space-y-3 sm:space-y-2">
              {part.items.map((item) => (
                <li key={item.key} className="grid grid-cols-[minmax(0,1fr)_96px_44px] gap-2 border-b border-[#E6EEEB] pb-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_110px_44px] sm:border-0 sm:pb-0">
                  <input aria-label="Item name" placeholder={draft.kind === 'menu' ? 'Masala dosa' : 'Fan repair'} maxLength={150} value={item.name} onChange={(event) => changeRow(part, item.key, { name: event.target.value })} className={`${box} max-sm:col-span-3`} />
                  <input aria-label="Note" placeholder={draft.kind === 'menu' ? 'Note: 2 pieces' : 'Note: per hour'} maxLength={60} value={item.note} onChange={(event) => changeRow(part, item.key, { note: event.target.value })} className={box} />
                  <input aria-label="Price in rupees" placeholder="₹" type="number" inputMode="decimal" min="1" step="any" value={item.price} onChange={(event) => changeRow(part, item.key, { price: event.target.value })} className={box} />
                  <button type="button" aria-label={`Remove ${item.name || 'item'}`} onClick={() => changeSection(part.key, { items: part.items.filter((other) => other.key !== item.key) })} className="grid h-11 w-11 place-items-center rounded-lg text-[#546C68] hover:bg-[#FDECEA] hover:text-[#B42318]"><Trash2 className="h-5 w-5" aria-hidden="true" /></button>
                </li>
              ))}
            </ul>
            <button type="button" disabled={count >= MAX_CARD_ITEMS} onClick={() => changeSection(part.key, { items: [...part.items, row()] })} className="mt-3 inline-flex min-h-11 items-center gap-2 px-1 font-semibold text-[#0B7268] hover:underline disabled:opacity-50"><Plus className="h-5 w-5" aria-hidden="true" /> Add item</button>
          </fieldset>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" disabled={draft.sections.length >= 30 || count >= MAX_CARD_ITEMS} onClick={() => change({ sections: [...draft.sections, section()] })} className={light}><Plus className="h-5 w-5 text-[#0B7268]" aria-hidden="true" /> {draft.sections.length ? 'Add section' : 'Type the items'}</button>
        {reads && (
          <>
            <input ref={photo} type="file" hidden aria-label="Photo to read" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ''; if (file) void readPhoto(file); }} />
            <button type="button" disabled={Boolean(busy)} onClick={() => photo.current?.click()} className={light}><ScanText className="h-5 w-5 text-[#0B7268]" aria-hidden="true" /> Read items from a photo</button>
          </>
        )}
      </div>
      {count >= MAX_CARD_ITEMS && <p className="mt-3 text-sm text-[#546C68]">A card can hold {MAX_CARD_ITEMS} items.</p>}

      <div className="sticky bottom-[calc(60px+env(safe-area-inset-bottom))] z-20 -mx-4 mt-8 border-t border-[#DAE5E1] bg-white px-4 py-3 lg:bottom-0 lg:mx-0 lg:px-0">
        {problem && <p role="alert" className="mb-2 font-semibold text-[#B42318]">{problem}</p>}
        <div className="flex items-center gap-4">
          <button type="button" disabled={Boolean(busy)} onClick={() => void submit()} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0B7268] px-6 font-bold text-white hover:bg-[#095A54] disabled:opacity-50">
            {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Check className="h-5 w-5" aria-hidden="true" />} Save {cardName}
          </button>
          <span role="status" className="text-sm text-[#546C68]">{busy || (dirty ? 'You have changes to save.' : '')}</span>
        </div>
      </div>
    </section>
  );
}
