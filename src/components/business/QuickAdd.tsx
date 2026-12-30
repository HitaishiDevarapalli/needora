'use client';

import { useEffect, useRef, useState } from 'react';
import { Camera, FileSpreadsheet, ListChecks, Loader2, Mic, Plus, Square, Trash2 } from 'lucide-react';
import ItemPicture from './ItemPicture';
import { useDoraVoice } from '@/hooks/useDoraVoice';
import { MAX_ITEMS, itemsFromRows, parseCsv, parseXlsx, readItems, type ListItem } from '@/lib/catalog/itemList';
import { sameCategory } from '@/lib/catalog/subcategories';
import { READY_LISTS } from '@/lib/catalog/readyLists';

type Way = 'ready' | 'photo' | 'speak' | 'file';
interface Row { key: number; name: string; price: string; image?: string }

const WAYS: { id: Way; icon: typeof Mic; title: string; about: string }[] = [
  { id: 'ready', icon: ListChecks, title: 'Ready list', about: 'Tick what you sell' },
  { id: 'photo', icon: Camera, title: 'Photo', about: 'A bill or price list' },
  { id: 'speak', icon: Mic, title: 'Speak or type', about: '“Parle-G 5 rupees”' },
  { id: 'file', icon: FileSpreadsheet, title: 'Excel file', about: 'From your billing app' },
];
const LANGUAGES = [['te', 'తెలుగు'], ['hi', 'हिन्दी'], ['en', 'English']] as const;
const field = 'min-h-11 rounded-lg border border-[#CFDDD8] bg-white px-3 outline-none focus:border-[#0B7268] focus:ring-2 focus:ring-[#0B7268]/20';

/** Shrinks a phone photo so it uploads quickly, while small print stays readable. */
export async function shrink(file: File) {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  canvas.getContext('2d')!.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.82);
}

/** Adds many small items at once. Whatever way they arrive, the owner checks one list before anything is saved. */
export default function QuickAdd({ shopCategory, categories, onSaved }: { shopCategory: string; categories: string[]; onSaved: (message: string) => void }) {
  const [way, setWay] = useState<Way | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [pickedList, setList] = useState('');
  const list = pickedList || READY_LISTS.find((item) => item.match.test(shopCategory))?.id || 'kirana';
  const [text, setText] = useState('');
  const [language, setLanguage] = useState<'te' | 'hi' | 'en'>('te');
  const [photoWorks, setPhotoWorks] = useState<boolean | null>(null);
  // The categories arrive a moment after the shop, so the shop's own one is worked out as we draw.
  const [pickedCategory, setCategory] = useState('');
  const category = pickedCategory || categories.find((name) => name.toLowerCase() === shopCategory.toLowerCase()) || categories.find((name) => sameCategory(shopCategory, name)) || '';
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const [uploads, setUploads] = useState(0);
  const nextKey = useRef(1);
  const voice = useDoraVoice(language);

  useEffect(() => {
    if (way !== 'photo' || photoWorks !== null) return;
    let live = true;
    void fetch('/api/business/read-list').then((response) => response.json()).then((body) => live && setPhotoWorks(Boolean(body.photo))).catch(() => live && setPhotoWorks(false));
    return () => { live = false; };
  }, [way, photoWorks]);

  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const add = (items: ListItem[]) => {
    setRows((now) => [
      ...now,
      ...items.filter((item) => !now.some((row) => same(row.name, item.name))).map((item) => ({ key: nextKey.current++, name: item.name, price: item.price ? String(item.price) : '' })),
    ].slice(0, MAX_ITEMS));
  };
  const run = async (label: string, work: () => Promise<ListItem[]>) => {
    setBusy(label);
    setProblem('');
    try {
      const items = await work();
      if (!items.length) throw new Error('We couldn’t find any items. Try again, or type them.');
      add(items);
      return true;
    } catch (error) {
      setProblem(error instanceof Error && error.message ? error.message : 'We couldn’t read that. Please try again.');
      return false;
    } finally {
      setBusy('');
    }
  };
  const read = async (body: object) => {
    const response = await fetch('/api/business/read-list', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const answer = await response.json().catch(() => null);
    if (!response.ok) throw new Error(answer?.error || 'We couldn’t read that. Please try again.');
    return answer.items as ListItem[];
  };

  const readPhoto = (file?: File) => file && void run('Reading the photo…', async () => read({ image: await shrink(file).catch(() => { throw new Error('This picture can’t be opened. Try a JPG or PNG photo.'); }) }));
  const readText = async () => { if (await run('Reading your list…', () => read({ text }))) setText(''); };
  const readFile = (file?: File) => file && void run('Opening the file…', async () => {
    if (file.size > 8_000_000) throw new Error('This file is too large. Keep it under 8 MB.');
    try {
      return itemsFromRows(/\.xlsx$/i.test(file.name) ? await parseXlsx(await file.arrayBuffer()) : parseCsv(await file.text()));
    } catch {
      throw new Error('This file can’t be opened. Save it as .xlsx or .csv and try again.');
    }
  });

  const missing = rows.filter((row) => !(Number(row.price) > 0) || row.name.trim().length < 2).length;
  const save = async () => {
    setBusy('Saving…');
    setProblem('');
    try {
      const response = await fetch('/api/sync/retailer', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_products', payload: { items: rows.map((row) => ({ name: row.name.trim(), price: Number(row.price), category, image: row.image })) } }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      setRows([]);
      setWay(null);
      onSaved(`${body.added} ${body.added === 1 ? 'item' : 'items'} added.${body.skipped ? ` ${body.skipped} already in your list.` : ''}`);
    } catch (error) {
      setProblem(error instanceof Error && error.message ? error.message : 'We couldn’t save these. Please try again.');
    } finally {
      setBusy('');
    }
  };
  const chosen = READY_LISTS.find((item) => item.id === list)!;

  return (
    <section aria-labelledby="quick-add-title">
      <h3 id="quick-add-title" className="text-lg font-bold">Add many items at once</h3>
      <p className="mt-1 text-[#546C68]">You check the names and prices before customers see them.</p>
      <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#DAE5E1] bg-[#DAE5E1] lg:grid-cols-4">
        {WAYS.map(({ id, icon: Icon, title, about }) => (
          <button key={id} type="button" aria-pressed={way === id} onClick={() => { setProblem(''); setWay(way === id ? null : id); }}
            className={`flex min-h-20 items-center gap-3 p-4 text-left ${way === id ? 'bg-[#E3F1EC]' : 'bg-white hover:bg-[#F5F8F6]'}`}>
            <Icon className="h-6 w-6 shrink-0 text-[#0B7268]" strokeWidth={1.7} aria-hidden="true" />
            <span><span className="block font-semibold">{title}</span><span className="block text-sm text-[#546C68]">{about}</span></span>
          </button>
        ))}
      </div>

      {way === 'ready' && (
        <div className="mt-5">
          <label className="font-semibold">Type of shop
            <select value={list} onChange={(event) => setList(event.target.value)} className={`${field} mt-1.5 block w-full font-normal sm:max-w-xs`}>
              {READY_LISTS.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
          </label>
          {chosen.groups.map((group) => (
            <fieldset key={group.title} className="mt-5">
              <legend className="mb-2 font-semibold">{group.title}</legend>
              <div className="flex flex-wrap gap-2">
                {group.items.map((name) => {
                  const on = rows.some((row) => same(row.name, name));
                  return (
                    <label key={name} className={`inline-flex min-h-11 cursor-pointer items-center rounded-lg border px-3 text-[15px] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#0B7268]/40 ${on ? 'border-[#0B7268] bg-[#E3F1EC] font-semibold text-[#095A54]' : 'border-[#CFDDD8] hover:border-[#0B7268]'}`}>
                      <input type="checkbox" className="sr-only" checked={on} onChange={() => (on ? setRows((now) => now.filter((row) => !same(row.name, name))) : add([{ name, price: null }]))} />
                      {name}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>
      )}

      {way === 'photo' && (
        <div className="mt-5 rounded-2xl bg-[#F5F8F6] p-5">
          {photoWorks === false ? <p>Reading photos isn’t available right now. Use “Speak or type” instead.</p> : (
            <>
              <p className="text-[#546C68]">Place the bill or price list flat, in good light, and fill the photo with it.</p>
              <label className="mt-4 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-[#0B7268] px-5 font-semibold text-white hover:bg-[#095A54] has-[:disabled]:opacity-60 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#0B7268]/30">
                <Camera className="h-5 w-5" aria-hidden="true" /> Take or choose a photo
                <input type="file" accept="image/*" className="sr-only" disabled={Boolean(busy) || !photoWorks} onChange={(event) => { readPhoto(event.target.files?.[0]); event.target.value = ''; }} />
              </label>
            </>
          )}
        </div>
      )}

      {way === 'speak' && (
        <div className="mt-5 rounded-2xl bg-[#F5F8F6] p-5">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Language you speak">
            {LANGUAGES.map(([code, name]) => (
              <button key={code} type="button" lang={code} aria-pressed={language === code} onClick={() => setLanguage(code)} className={`min-h-11 rounded-lg border px-4 font-semibold ${language === code ? 'border-[#0B7268] bg-white text-[#095A54]' : 'border-transparent text-[#546C68]'}`}>{name}</button>
            ))}
            <button type="button" onClick={() => void voice.listen((heard) => setText((now) => (now.trim() ? `${now.trim()}\n${heard}` : heard)))} className={`ml-auto inline-flex min-h-11 items-center gap-2 rounded-xl px-5 font-semibold text-white ${voice.listening ? 'bg-[#B42318]' : 'bg-[#0B7268] hover:bg-[#095A54]'}`}>
              {voice.listening ? <><Square className="h-4 w-4" aria-hidden="true" /> Stop</> : <><Mic className="h-5 w-5" aria-hidden="true" /> Speak</>}
            </button>
          </div>
          {voice.listening && <p role="status" className="mt-3 font-semibold text-[#0B7268]">Listening… say an item and its price.</p>}
          {voice.error && <p role="alert" className="mt-3 text-[#B42318]">{voice.error}</p>}
          <label className="mt-4 block font-semibold">Your items
            <textarea value={text} onChange={(event) => setText(event.target.value)} rows={5} maxLength={8000} placeholder={'Parle-G 5 rupees\nSurf Excel sachet 10 rupees\nSugar 1 kg ₹45'} className={`${field} mt-1.5 block w-full py-3 font-normal`} />
          </label>
          <button type="button" disabled={text.trim().length < 2 || Boolean(busy)} onClick={() => void readText()} className="mt-3 min-h-11 rounded-xl bg-[#062B2A] px-5 font-semibold text-white disabled:opacity-50">Make my list</button>
        </div>
      )}

      {way === 'file' && (
        <div className="mt-5 rounded-2xl bg-[#F5F8F6] p-5">
          <p className="text-[#546C68]">The file needs one column with item names and one with prices.</p>
          <label className="mt-4 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-[#0B7268] px-5 font-semibold text-white hover:bg-[#095A54] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#0B7268]/30">
            <FileSpreadsheet className="h-5 w-5" aria-hidden="true" /> Choose an Excel or CSV file
            <input type="file" accept=".xlsx,.csv,.txt,text/csv" className="sr-only" disabled={Boolean(busy)} onChange={(event) => { readFile(event.target.files?.[0]); event.target.value = ''; }} />
          </label>
        </div>
      )}

      {busy && <p role="status" className="mt-4 flex items-center gap-2 font-semibold text-[#0B7268]"><Loader2 className="h-5 w-5 animate-spin" /> {busy}</p>}
      {problem && <p role="alert" className="mt-4 rounded-xl bg-[#FEF3F2] p-4 text-[#B42318]">{problem}</p>}

      {rows.length > 0 && (
        <div className="mt-6 rounded-2xl border border-[#DAE5E1] p-4 sm:p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h4 className="text-lg font-bold">Check your list <span className="font-normal text-[#546C68]">({rows.length})</span></h4>
            <label className="text-sm font-semibold">Category
              <select value={category} onChange={(event) => setCategory(event.target.value)} className={`${field} mt-1 block max-w-[240px] font-normal`}>
                <option value="" disabled>Choose a category</option>
                {categories.map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>
          </div>
          <p className="mt-3 text-[15px] text-[#546C68]">Tap Photo to add a picture of each item. You can also add pictures later.</p>
          <ul className="mt-3 divide-y divide-[#E6EEEB]">
            {rows.map((row) => {
              const change = (values: Partial<Row>) => setRows((now) => now.map((item) => (item.key === row.key ? { ...item, ...values } : item)));
              return (
                <li key={row.key} className="flex items-center gap-2 py-2">
                  <ItemPicture url={row.image} name={row.name} onPicture={(image) => change({ image })} onProblem={setProblem} onBusy={(on) => setUploads((now) => now + (on ? 1 : -1))} />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:gap-2">
                  <input aria-label="Item name" value={row.name} maxLength={150} onChange={(event) => change({ name: event.target.value })} className={`${field} w-full min-w-0 sm:flex-1`} />
                  <span className="relative w-28 shrink-0 sm:w-32">
                    <span aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-[#546C68]">₹</span>
                    <input aria-label={`Price of ${row.name}`} inputMode="decimal" placeholder="Price" value={row.price} onChange={(event) => change({ price: event.target.value.replace(/[^\d.]/g, '') })} className={`${field} w-full !pl-7 ${row.price ? '' : 'border-[#B42318]'}`} />
                  </span>
                  </div>
                  <button type="button" aria-label={`Remove ${row.name}`} onClick={() => setRows((now) => now.filter((item) => item.key !== row.key))} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-[#546C68] hover:bg-[#F5F8F6] hover:text-[#B42318]"><Trash2 className="h-5 w-5" /></button>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={() => setRows((now) => [...now, { key: nextKey.current++, name: '', price: '' }])} className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold text-[#0B7268]"><Plus className="h-5 w-5" /> Add a line</button>
          <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[#E6EEEB] pt-4">
            <button type="button" disabled={Boolean(busy) || uploads > 0 || missing > 0 || !category} onClick={() => void save()} className="min-h-12 rounded-xl bg-[#0B7268] px-6 font-semibold text-white hover:bg-[#095A54] disabled:opacity-50">Add {rows.length} {rows.length === 1 ? 'item' : 'items'} to my shop</button>
            <p className="text-[15px] text-[#546C68]">{uploads > 0 ? 'Uploading pictures…' : missing ? `${missing} ${missing === 1 ? 'line needs' : 'lines need'} a name and price.` : !category ? 'Choose a category.' : 'Customers will see these straight away.'}</p>
          </div>
        </div>
      )}
    </section>
  );
}
