'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mic, Search, Send, Square, Undo2, Volume2 } from 'lucide-react';
import { Button, Dialog, INPUT } from '@/components/admin/kit';
import { useDoraVoice } from '@/hooks/useDoraVoice';
import { DORA_LOCALE, type DoraLanguage } from '@/lib/dora-i18n';
import { findProduct, type Move, type Understood } from '@/lib/stock/understand';
import { STOCK_UNITS, UNIT_WORDS, ONE_UNIT, amount, isLow, lowLevel, readUnit, tidy, toStock, type StockItem, type StockUnit } from '@/lib/stock/units';
import { STOCK_WORDS, answer, askToSave, needsSize, problem, saved, toOrder, type Sold } from '@/lib/stock/words';
import styles from './StockDesk.module.css';

interface Change { id: string; productId: string; before: number | null; after: number | null; reason: string; note: string; at: string; undone: boolean }
interface Stock { items: StockItem[]; sold: Sold; history: Change[] }
/** One change waiting for a yes. Everything the voice got wrong can be corrected here. */
interface Draft { productId: string; name: string; move: Move; quantity: string; unit: string; size: string; price: string; usePrice: boolean; error?: string }

const LANGUAGES: [DoraLanguage, string][] = [['en', 'English'], ['te', 'తెలుగు'], ['hi', 'हिन्दी']];
const MOVES: Move[] = ['in', 'out', 'set'];
const SPOKEN_UNITS = [...STOCK_UNITS, 'dozen', 'quintal', 'gram'] as const;
const EXTRA_UNITS: Record<DoraLanguage, Record<string, string>> = {
  en: { dozen: 'dozen', quintal: 'quintals', gram: 'grams' }, te: { dozen: 'డజన్లు', quintal: 'క్వింటాళ్లు', gram: 'గ్రాములు' }, hi: { dozen: 'दर्जन', quintal: 'क्विंटल', gram: 'ग्राम' },
};
/** The choice in the unit list that means what was said. */
const unitChoice = (said: string | null, item?: StockItem) => {
  const read = said ? readUnit(said) : null;
  if (!read) return item?.unit || 'piece';
  return read.factor === 1 ? read.unit : read.factor === 12 ? 'dozen' : read.factor === 100 ? 'quintal' : read.factor === .001 && read.unit === 'kg' ? 'gram' : read.unit;
};
const LABEL = 'block text-sm font-semibold text-[#2C4643]';
const PANEL = 'rounded-2xl border border-[#DAE5E1] bg-white';

/** Stock kept by speaking, in English, Telugu, Hindi or a mix. */
export default function StockDesk() {
  const [lang, setLang] = useState<DoraLanguage>('en');
  const [loud, setLoud] = useState(true);
  const [stock, setStock] = useState<Stock | null>(null);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [heard, setHeard] = useState('');
  const [said, setSaid] = useState('');
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [busy, setBusy] = useState(false);
  const [find, setFind] = useState('');
  const [open, setOpen] = useState<StockItem | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const voice = useDoraVoice(lang);
  const words = STOCK_WORDS[lang];
  const items = useMemo(() => stock?.items || [], [stock]);

  useEffect(() => {
    try {
      const kept = localStorage.getItem('needora_stock_language') || localStorage.getItem('needora_lang_v35');
      if (kept === 'te' || kept === 'hi') setLang(kept);
      if (localStorage.getItem('needora_stock_quiet') === '1') setLoud(false);
    } catch { /* Works without storage. */ }
  }, []);
  const load = useCallback(async () => {
    const response = await fetch('/api/business/stock', { cache: 'no-store' }).catch(() => null);
    const body = await response?.json().catch(() => null);
    if (!response?.ok) { setError(body?.error || 'We couldn’t load your stock. Check your connection.'); return null; }
    setError('');
    setStock(body);
    return body as Stock;
  }, []);
  useEffect(() => { void load(); }, [load]);

  const keep = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* Works without storage. */ } };
  const tell = (line: string) => { setSaid(line); if (loud && line) voice.speak(line); };
  const post = async (body: unknown) => {
    const response = await fetch('/api/business/stock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    return { ok: Boolean(response?.ok), body: (await response?.json().catch(() => null)) || {} };
  };

  /** What a draft does to the count, or the one question it still needs answered. */
  const work = (draft: Draft) => {
    const item = items.find((row) => row.id === draft.productId) || null;
    const quantity = Number(draft.quantity);
    const unit = draft.unit;
    const first = toStock(item, quantity, unit);
    const ask = 'ask' in first ? first.ask : null;
    const result = ask && Number(draft.size) > 0 ? toStock(item, quantity, unit, { [ask.one]: Number(draft.size) }) : first;
    const counted = 'ask' in result ? null : result;
    const after = !counted ? null : draft.move === 'set' ? counted.quantity : draft.move === 'in' ? tidy((item?.quantity || 0) + counted.quantity) : item?.quantity == null ? null : tidy(item.quantity - counted.quantity);
    return { item, ask, counted, after };
  };

  const describe = (list: Draft[]) => list.map((draft) => {
    const { ask, counted } = work(draft);
    return counted ? askToSave(draft.name, draft.move, counted.quantity, counted.unit, lang) : needsSize(draft.name, ask!.one, ask!.of, lang);
  }).join(' ');

  const save = async (list = drafts) => {
    if (!list.length || busy) return;
    setBusy(true);
    const { ok, body } = await post({
      action: 'save', note: heard,
      changes: list.map((draft) => ({
        productId: draft.productId || null, name: draft.name, move: draft.move, quantity: Number(draft.quantity), unit: draft.unit,
        ...(Number(draft.size) > 0 ? { size: Number(draft.size) } : {}), price: (!draft.productId || draft.usePrice) && Number(draft.price) > 0 ? Number(draft.price) : null,
      })),
    });
    setBusy(false);
    if (!ok) { tell(problem(body.code, body.error, lang)); return; }
    const results = body.results as { ok: boolean; code?: string; error?: string; name: string; quantity: number; unit: StockUnit; low: number | null }[];
    const wrong = list.flatMap((draft, index) => (results[index]?.ok ? [] : [{ ...draft, error: problem(results[index]?.code, results[index]?.error || '', lang) }]));
    setDrafts(wrong);
    await load();
    tell([saved(results.filter((row) => row.ok), lang), ...wrong.map((draft) => `${draft.name}: ${draft.error}`)].filter(Boolean).join(' '));
  };

  const undo = async (id?: string) => {
    setBusy(true);
    const { ok, body } = await post({ action: 'undo', ...(id ? { id } : {}) });
    setBusy(false);
    if (ok) await load();
    tell(ok ? saved(body.results, lang) : problem(body.code, body.error, lang));
  };

  const hear = async (spoken: string) => {
    const line = spoken.trim();
    if (!line) return;
    setHeard(line);
    setText('');
    setSaid('');
    setBusy(true);
    const { ok, body } = await post({ action: 'understand', text: line });
    setBusy(false);
    if (!ok) { tell(problem(body.code, body.error, lang)); return; }
    const meant = body as Understood;
    if (meant.kind === 'yes' && drafts.length) { void save(); return; }
    if (meant.kind === 'no') { setDrafts([]); return; }
    if (meant.kind === 'undo') { void undo(); return; }
    if (meant.kind === 'question') { tell(answer(meant.question, meant.productIds, meant.missing, items, stock?.sold || {}, lang)); return; }
    if (meant.kind !== 'changes') { tell(words.noHear); return; }
    const next = meant.changes.map((change): Draft => {
      const item = items.find((row) => row.id === change.productId);
      return { productId: change.productId || '', name: change.name, move: change.move, quantity: String(change.quantity), unit: unitChoice(change.unit, item), size: change.size ? String(change.size) : '', price: change.price ? String(change.price) : '', usePrice: false };
    });
    setDrafts(next);
    tell(describe(next));
  };

  const edit = (index: number, patch: Partial<Draft>) => setDrafts((now) => now.map((draft, at) => (at === index ? { ...draft, ...patch, error: undefined } : draft)));
  const ready = drafts.every((draft) => { const { counted } = work(draft); return counted && Number(draft.quantity) >= 0 && draft.quantity !== '' && draft.name.trim().length > 1 && (draft.productId || Number(draft.price) > 0); });
  const low = items.filter(isLow).sort((a, b) => a.quantity! - b.quantity!);
  const shown = find.trim() ? items.filter((item) => item.name.toLowerCase().includes(find.trim().toLowerCase()) || findProduct(find, [item])) : items;
  const nameOf = (id: string) => items.find((item) => item.id === id)?.name || '';
  const when = (at: string) => new Date(at).toLocaleString(DORA_LOCALE[lang], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const reasons: Record<string, string> = { in: words.added, out: words.took, set: words.counting, undo: words.back, other: words.other };
  const unitOptions = SPOKEN_UNITS.map((unit) => <option key={unit} value={unit}>{EXTRA_UNITS[lang][unit] || UNIT_WORDS[lang][unit as StockUnit]}</option>);

  return (
    <section className="space-y-5" lang={lang} ref={top}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-2xl font-semibold">{words.title}</h2><p className="mt-1 text-[#546C68]">{words.intro}</p></div>
        <div role="group" aria-label="Language" className="flex rounded-xl border border-[#CFDDD8] bg-white p-1">
          {LANGUAGES.map(([code, label]) => (
            <button key={code} type="button" lang={code} aria-pressed={lang === code} onClick={() => { setLang(code); setSaid(''); keep('needora_stock_language', code); }} className={`min-h-10 rounded-lg px-3.5 text-[15px] font-semibold ${lang === code ? 'bg-[#0B7268] text-white' : 'text-[#2C4643] hover:bg-[#F5F8F6]'}`}>{label}</button>
          ))}
        </div>
      </div>

      <div className={`${PANEL} overflow-hidden`}>
        <div className={styles.talk}>
          <button type="button" disabled={busy} aria-pressed={voice.listening} onClick={() => (voice.listening ? voice.finish() : void voice.listen((value) => void hear(value)))} className={`${styles.mic} ${voice.listening ? styles.on : ''}`}>
            {voice.listening ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
            <span className="sr-only">{voice.listening ? words.listening : words.speak}</span>
          </button>
          <div className="min-w-0 flex-1">
            <p role="status" className="text-xl font-semibold">{busy ? words.thinking : voice.listening ? words.listening : words.speak}</p>
            {heard && <p className="mt-2 text-[#546C68]">{words.heard}: <span className="text-[#0C2422]">{heard}</span></p>}
            {said && <p role="status" aria-live="polite" className="mt-2 text-lg font-medium leading-snug text-[#095A54]">{said}</p>}
            {voice.error && !said && <p role="alert" className="mt-2 text-[#B42318]">{voice.error}</p>}
            {!heard && (
              <div className="mt-3"><p className="text-sm text-[#546C68]">{words.try}</p>
                <ul className="mt-2 flex flex-wrap gap-2">{words.examples.map((line) => <li key={line}><button type="button" onClick={() => setText(line)} className="min-h-10 rounded-lg bg-white px-3 text-[15px] text-[#095A54] hover:underline">{line}</button></li>)}</ul>
              </div>
            )}
          </div>
        </div>

        {drafts.length > 0 && (
          <div className="border-t border-[#DAE5E1] p-4 sm:p-5">
            {drafts.map((draft, index) => {
              const { item, ask, counted, after } = work(draft);
              return (
                <div key={index} className={index ? 'mt-5 border-t border-[#E6EEEB] pt-5' : ''}>
                  <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
                    <label className={LABEL}>{words.product}
                      <select value={draft.productId} onChange={(event) => { const row = items.find((one) => one.id === event.target.value); edit(index, { productId: event.target.value, name: row?.name || draft.name }); }} className={`${INPUT} mt-1 !text-base`}>
                        <option value="">{words.newProduct}: {draft.productId ? '…' : draft.name}</option>
                        {items.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
                      </select>
                    </label>
                    <label className={LABEL}>{words.quantity}<input type="number" inputMode="decimal" min={0} step="any" value={draft.quantity} onChange={(event) => edit(index, { quantity: event.target.value })} className={`${INPUT} mt-1 !text-base`} /></label>
                    <label className={LABEL}>{words.unit}<select value={draft.unit} onChange={(event) => edit(index, { unit: event.target.value, size: '' })} className={`${INPUT} mt-1 !text-base`}>{unitOptions}</select></label>
                  </div>
                  <div role="group" aria-label={draft.name} className="mt-3 grid grid-cols-3 gap-2 sm:max-w-md">
                    {MOVES.map((move) => <button key={move} type="button" aria-pressed={draft.move === move} onClick={() => edit(index, { move })} className={`min-h-11 rounded-lg border px-2 text-[15px] font-semibold ${draft.move === move ? 'border-[#0B7268] bg-[#E3F1EC] text-[#095A54]' : 'border-[#CFDDD8] bg-white text-[#2C4643]'}`}>{words[move]}</button>)}
                  </div>
                  {ask && <label className={`${LABEL} mt-3 sm:max-w-md`}>{words.holds(ONE_UNIT[lang][ask.one], UNIT_WORDS[lang][ask.of])}<input autoFocus type="number" inputMode="decimal" min={0} step="any" value={draft.size} onChange={(event) => edit(index, { size: event.target.value })} className={`${INPUT} mt-1 !text-base`} /></label>}
                  {!draft.productId && (
                    <div className="mt-3 grid gap-3 sm:max-w-md sm:grid-cols-2">
                      <label className={LABEL}>{words.name}<input maxLength={150} value={draft.name} onChange={(event) => edit(index, { name: event.target.value })} className={`${INPUT} mt-1 !text-base`} /></label>
                      <label className={LABEL}>{words.price}<input type="number" inputMode="decimal" min={1} step="any" value={draft.price} onChange={(event) => edit(index, { price: event.target.value })} className={`${INPUT} mt-1 !text-base`} /></label>
                    </div>
                  )}
                  {item && Number(draft.price) > 0 && Number(draft.price) !== item.price && <label className="mt-3 flex min-h-10 items-center gap-3 text-[15px]"><input type="checkbox" checked={draft.usePrice} onChange={(event) => edit(index, { usePrice: event.target.checked })} className="h-5 w-5 accent-[#0B7268]" />{words.newPrice(draft.price)}</label>}
                  {counted && (
                    <p className="mt-3 text-[15px] text-[#546C68]">
                      {words.now}: {item?.quantity == null ? words.notCounted : amount(item.quantity, item.unit || counted.unit, lang)}
                      {after !== null && after >= 0 && <> <span aria-hidden="true">·</span> {words.after}: <strong className="text-[#0C2422]">{amount(after, counted.unit, lang)}</strong></>}
                    </p>
                  )}
                  {(draft.error || (after !== null && after < 0)) && <p role="alert" className="mt-2 font-semibold text-[#B42318]">{draft.error || problem('NOT_ENOUGH', '', lang)}</p>}
                </div>
              );
            })}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button type="button" disabled={busy || !ready} onClick={() => void save()} className="min-h-12 rounded-xl bg-[#0B7268] px-7 text-base font-semibold text-white hover:bg-[#095A54] disabled:opacity-50">{drafts.length > 1 ? words.saveAll : words.save}</button>
              <button type="button" disabled={busy} onClick={() => { setDrafts([]); setSaid(''); voice.stopSpeaking(); }} className="min-h-12 rounded-xl border border-[#CFDDD8] bg-white px-5 text-base font-semibold">{words.cancel}</button>
              {ready && <span className="text-sm text-[#546C68]">{words.sayYes}</span>}
            </div>
          </div>
        )}

        <form onSubmit={(event) => { event.preventDefault(); void hear(text); }} className="flex items-center gap-2 border-t border-[#DAE5E1] p-3 sm:px-5">
          <input aria-label={words.type} value={text} maxLength={600} onChange={(event) => setText(event.target.value)} placeholder={words.type} className={`${INPUT} min-h-12 !text-base`} />
          <button disabled={busy || !text.trim()} aria-label={words.send} className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-[#0B7268] text-white disabled:opacity-40"><Send className="h-5 w-5" aria-hidden="true" /></button>
          <button type="button" aria-pressed={loud} aria-label={words.hear} title={words.hear} onClick={() => { if (loud) voice.stopSpeaking(); keep('needora_stock_quiet', loud ? '1' : '0'); setLoud(!loud); }} className={`grid h-12 w-12 shrink-0 place-items-center rounded-lg border ${loud ? 'border-[#0B7268] bg-[#E3F1EC] text-[#095A54]' : 'border-[#CFDDD8] text-[#546C68]'}`}><Volume2 className="h-5 w-5" aria-hidden="true" /></button>
        </form>
      </div>

      {error && <p role="alert" className="rounded-xl bg-[#FEF3F2] p-4 font-semibold text-[#B42318]">{error}</p>}
      {stock && (
        <>
          <div className={`${PANEL} p-4 sm:p-5`}>
            <h3 className="text-lg font-bold">{words.low}{low.length > 0 && ` (${low.length})`}</h3>
            {!low.length ? <p className="mt-1 text-[#546C68]">{words.lowNone}</p> : (
              <ul className="mt-2 grid gap-x-10 sm:grid-cols-2">
                {low.slice(0, 12).map((item) => { const more = toOrder(item, stock.sold); return (
                  <li key={item.id} className="flex items-baseline justify-between gap-4 border-b border-[#E6EEEB] py-3">
                    <button type="button" onClick={() => setOpen(item)} className="min-w-0 text-left font-semibold hover:text-[#0B7268]">{item.name}</button>
                    <span className="shrink-0 text-right"><strong className="text-[#B42318]">{item.quantity ? amount(item.quantity, item.unit, lang) : words.outOf}</strong>{more > 0 && <span className="block text-sm text-[#546C68]">{{ en: 'Order', te: 'తెప్పించండి', hi: 'मंगवाएँ' }[lang]} {amount(more, item.unit, lang)}</span>}</span>
                  </li>
                ); })}
              </ul>
            )}
          </div>

          <div className={`${PANEL} p-4 sm:p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-bold">{words.all}</h3>
              {items.length > 6 && <label className="flex w-full items-center gap-2 rounded-lg border border-[#CFDDD8] px-3 sm:w-64"><Search className="h-4 w-4 text-[#0B7268]" aria-hidden="true" /><span className="sr-only">{words.search}</span><input type="search" value={find} onChange={(event) => setFind(event.target.value)} placeholder={words.search} className="h-11 w-full min-w-0 bg-transparent text-base outline-none" /></label>}
            </div>
            {!shown.length ? <p className="mt-2 text-[#546C68]">{items.length ? words.noMatch : words.none}</p> : (
              <ul className="mt-2">
                {shown.slice(0, 200).map((item) => (
                  <li key={item.id} className="flex items-center gap-3 border-b border-[#E6EEEB] py-3 last:border-0">
                    <span className="min-w-0 flex-1 font-semibold">{item.name}{item.quantity !== null && isLow(item) && <span className="ml-2 inline-block rounded bg-[#FEF3F2] px-2 py-0.5 text-xs font-semibold text-[#B42318]">{words.low}</span>}</span>
                    <span className={`shrink-0 text-right ${item.quantity === null ? 'text-sm text-[#546C68]' : 'font-semibold'}`}>{item.quantity === null ? words.notCounted : amount(item.quantity, item.unit, lang)}</span>
                    <button type="button" aria-label={`${words.change} ${item.name}`} onClick={() => setOpen(item)} className="min-h-10 shrink-0 rounded-lg border border-[#CFDDD8] px-3 text-sm font-semibold hover:border-[#0B7268]">{words.change}</button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className={`${PANEL} p-4 sm:p-5`}>
            <h3 className="text-lg font-bold">{words.recent}</h3>
            {!stock.history.length ? <p className="mt-1 text-[#546C68]">{words.noRecent}</p> : (
              <ul className="mt-2">
                {stock.history.slice(0, 15).map((row) => {
                  const item = items.find((one) => one.id === row.productId);
                  const moved = row.before === null || row.after === null ? row.after : tidy(Math.abs(row.after - row.before));
                  return (
                    <li key={row.id} className="flex items-center gap-3 border-b border-[#E6EEEB] py-3 last:border-0">
                      <span className="min-w-0 flex-1"><strong className={row.undone ? 'text-[#546C68] line-through' : ''}>{nameOf(row.productId)}</strong><span className="block text-sm text-[#546C68]">{reasons[row.reason] || words.other}{moved !== null && row.reason !== 'set' && `, ${amount(moved, item?.unit || null, lang)}`}{row.after !== null && row.reason === 'set' && `, ${amount(row.after, item?.unit || null, lang)}`}. {when(row.at)}</span></span>
                      {row.undone ? <span className="text-sm text-[#546C68]">{words.undone}</span> : ['in', 'out', 'set'].includes(row.reason) && item && <button type="button" disabled={busy} aria-label={`${words.undo} ${item.name}`} onClick={() => void undo(row.id)} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#CFDDD8] px-3 text-sm font-semibold hover:border-[#0B7268]"><Undo2 className="h-4 w-4" aria-hidden="true" />{words.undo}</button>}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}
      {open && <ItemSettings item={open} lang={lang} onClose={() => setOpen(null)} onSaved={async (line) => { setOpen(null); await load(); setSaid(line); }} post={post} onCount={(item) => { setOpen(null); setHeard(''); setSaid(''); setDrafts([{ productId: item.id, name: item.name, move: item.quantity === null ? 'set' : 'in', quantity: '', unit: item.unit || 'piece', size: '', price: '', usePrice: false }]); top.current?.scrollIntoView({ behavior: 'smooth' }); }} />}
    </section>
  );
}

/** How one product is counted, and when to warn about it. */
function ItemSettings({ item, lang, post, onClose, onSaved, onCount }: {
  item: StockItem; lang: DoraLanguage; post: (body: unknown) => Promise<{ ok: boolean; body: any }>; onClose: () => void; onSaved: (line: string) => void; onCount: (item: StockItem) => void;
}) {
  const words = STOCK_WORDS[lang];
  const [unit, setUnit] = useState<StockUnit>(item.unit || 'piece');
  const [warn, setWarn] = useState(String(lowLevel(item)));
  const kept = Object.entries(item.packs)[0] as [StockUnit, number] | undefined;
  const [pack, setPack] = useState<StockUnit | ''>(kept?.[0] || '');
  const [size, setSize] = useState(kept ? String(kept[1]) : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const { ok, body } = await post({ action: 'settings', productId: item.id, unit, low: warn === '' ? null : Number(warn), pack: pack && Number(size) > 0 ? { unit: pack, size: Number(size) } : null });
    setBusy(false);
    if (ok) onSaved(''); else setError(problem(body.code, body.error, lang));
  };
  const options = (without?: string) => STOCK_UNITS.filter((one) => one !== without).map((one) => <option key={one} value={one}>{UNIT_WORDS[lang][one]}</option>);
  return (
    <Dialog title={item.name} onClose={onClose}>
      <p className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F5F8F6] p-4"><span>{words.now}: <strong>{item.quantity === null ? words.notCounted : amount(item.quantity, item.unit, lang)}</strong></span><Button tone="primary" onClick={() => onCount(item)}>{words.move}</Button></p>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <label className={LABEL}>{words.counted}<select value={unit} onChange={(event) => { setUnit(event.target.value as StockUnit); if (pack === event.target.value) setPack(''); }} className={`${INPUT} mt-1`}>{options()}</select></label>
        <label className={LABEL}>{words.warn} ({UNIT_WORDS[lang][unit]})<input type="number" inputMode="decimal" min={0} step="any" value={warn} onChange={(event) => setWarn(event.target.value)} className={`${INPUT} mt-1`} /></label>
        <label className={LABEL}>{words.pack}<select value={pack} onChange={(event) => setPack(event.target.value as StockUnit | '')} className={`${INPUT} mt-1`}><option value="">{words.packNone}</option>{options(unit)}</select></label>
        {pack && <label className={LABEL}>{words.holds(ONE_UNIT[lang][pack], UNIT_WORDS[lang][unit])}<input required type="number" inputMode="decimal" min={0.001} step="any" value={size} onChange={(event) => setSize(event.target.value)} className={`${INPUT} mt-1`} /></label>}
        {error && <p role="alert" className="font-semibold text-[#B42318] sm:col-span-2">{error}</p>}
        <div className="flex justify-end gap-2 sm:col-span-2"><Button onClick={onClose}>{words.close}</Button><Button type="submit" tone="primary" busy={busy}>{words.save}</Button></div>
      </form>
    </Dialog>
  );
}
