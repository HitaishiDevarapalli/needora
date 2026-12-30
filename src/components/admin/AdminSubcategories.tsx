'use client';

import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Plus } from 'lucide-react';
import { Button, Dialog, INPUT, Panel, plural } from '@/components/admin/kit';
import type { Ask, Say } from '@/components/admin/AdminRecords';
import { SUBCATEGORY_ICONS, SubcategoryIcon } from '@/components/marketplace/SubcategoryRow';
import { useNeedoraCategories } from '@/hooks/useNeedoraCategories';
import { useSubcategories } from '@/hooks/useSubcategories';
import { categoryKey, isBuiltIn, savedListOf, subcategoriesOf, type SavedSubcategory } from '@/lib/catalog/subcategories';

const LABEL = 'mb-1.5 block text-sm font-semibold text-[#0C2422]';
type Form = SavedSubcategory & { index: number };

/** The small choices customers see inside a category, and what partners suggest for them. */
export default function AdminSubcategories({ data, ask, say }: { data: any; ask: Ask; say: Say }) {
  const { categories, loading } = useNeedoraCategories();
  const { saved, reload } = useSubcategories();
  const [chosen, setChosen] = useState('');
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const category = chosen || categories[0]?.name || '';
  const items = useMemo(() => savedListOf(category, saved), [category, saved]);
  const listings: any[] = useMemo(() => [...(data?.products || []), ...(data?.services || [])], [data]);
  const twins = categories.filter((row) => row.name !== category && categoryKey(row.name) === categoryKey(category)).map((row) => row.name);

  // Something a partner typed that no list has yet.
  const suggestions = useMemo(() => {
    const found = new Map<string, { category: string; name: string; count: number }>();
    for (const row of listings) {
      if (!row.subcategory || !row.category) continue;
      if (savedListOf(row.category, saved).some((item) => item.name.toLowerCase() === row.subcategory.toLowerCase())) continue;
      const key = `${categoryKey(row.category)}|${row.subcategory.toLowerCase()}`;
      const seen = found.get(key);
      if (seen) seen.count += 1; else found.set(key, { category: row.category, name: row.subcategory, count: 1 });
    }
    return [...found.values()];
  }, [listings, saved]);

  const save = async (target: string, list: SavedSubcategory[], done: string) => {
    setBusy(true);
    const response = await fetch('/api/subcategories', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ category: target, items: list }) }).catch(() => null);
    const body = await response?.json().catch(() => null);
    if (response?.ok) { setForm(null); await reload(); say(done); } else say(body?.error || 'We couldn’t save that. Check your connection and try again.', true);
    setBusy(false);
  };
  const move = (index: number, by: number) => {
    const list = [...items];
    [list[index], list[index + by]] = [list[index + by], list[index]];
    void save(category, list, 'Order saved.');
  };
  const change = (index: number, patch: Partial<SavedSubcategory>, done: string) => save(category, items.map((item, at) => (at === index ? { ...item, ...patch } : item)), done);
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    const { index, ...item } = form;
    void (index < 0 ? save(category, [...items, item], `${item.name} added.`) : change(index, item, 'Saved.'));
  };
  const count = (item: SavedSubcategory) => {
    const match = subcategoriesOf(category, { [categoryKey(category)]: [{ ...item, active: true }] })[0];
    return listings.filter((row) => row.category && categoryKey(row.category) === categoryKey(category)
      && (row.subcategory?.toLowerCase() === item.name.toLowerCase() || match?.words.test(`${row.name} ${row.description || ''}`))).length;
  };

  return (
    <div className="space-y-5">
      {suggestions.length > 0 && (
        <Panel title="Suggested by shops and service partners" note="Add one, and customers can choose it too.">
          <ul>
            {suggestions.map((row) => (
              <li key={row.category + row.name} className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E9F0ED] px-5 py-3">
                <span><strong className="text-[#0C2422]">{row.name}</strong> <span className="text-sm text-[#546C68]">in {row.category}, on {plural(row.count, 'listing')}</span></span>
                <Button tone="primary" disabled={busy} onClick={() => void save(row.category, [...savedListOf(row.category, saved), { slug: '', name: row.name, icon: '', words: '', active: true }], `${row.name} added to ${row.category}.`)}>Add to {row.category}</Button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="w-full sm:w-80"><span className={LABEL}>Category</span>
          <select value={category} disabled={loading} onChange={(event) => setChosen(event.target.value)} className={INPUT}>{categories.map((row) => <option key={row.id} value={row.name}>{row.name}</option>)}</select>
        </label>
        <Button tone="primary" disabled={!category} onClick={() => setForm({ index: -1, slug: '', name: '', icon: '', words: '', active: true })}><Plus className="h-4 w-4" /> New subcategory</Button>
      </div>
      {twins.length > 0 && <p className="text-sm text-[#546C68]">The same list is used for {twins.join(', ')}.</p>}

      <Panel>
        {items.length ? (
          <ul>
            {items.map((item, index) => (
              <li key={item.slug} className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-[#E9F0ED] px-5 py-3 first:border-0">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#E3F1EC] text-[#0B7268] ${item.active ? '' : 'opacity-40'}`}><SubcategoryIcon name={item.icon} size={20} /></span>
                <span className="min-w-0 flex-1 basis-40">
                  <span className="block font-semibold text-[#0C2422]">{item.name}</span>
                  <span className="block text-sm text-[#546C68]">{item.active ? plural(count(item), 'listing') : 'Hidden from customers'}</span>
                </span>
                <span className="inline-flex flex-wrap gap-2">
                  <Button aria-label={`Move ${item.name} up`} disabled={busy || !index} onClick={() => move(index, -1)}><ArrowUp className="h-4 w-4" /></Button>
                  <Button aria-label={`Move ${item.name} down`} disabled={busy || index === items.length - 1} onClick={() => move(index, 1)}><ArrowDown className="h-4 w-4" /></Button>
                  <Button disabled={busy} aria-label={`Edit ${item.name}`} onClick={() => setForm({ ...item, index })}>Edit</Button>
                  <Button disabled={busy} aria-label={`${item.active ? 'Hide' : 'Show'} ${item.name}`} onClick={() => void change(index, { active: !item.active }, item.active ? 'Hidden from customers.' : 'Customers can see it again.')}>{item.active ? 'Hide' : 'Show'}</Button>
                  {!isBuiltIn(category, item.slug) && (
                    <Button tone="danger" disabled={busy} aria-label={`Delete ${item.name}`} onClick={async () => {
                      if (await ask({ title: `Delete ${item.name}?`, description: 'The listings in it stay on Needora.', confirmLabel: 'Delete', destructive: true })) await save(category, items.filter((_, at) => at !== index), `${item.name} deleted.`);
                    }}>Delete</Button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : <p className="px-5 py-10 text-center text-sm text-[#546C68]">{loading ? 'Loading…' : `${category} has no subcategories yet. Add the first one.`}</p>}
      </Panel>

      {form && (
        <Dialog title={form.index < 0 ? `New subcategory in ${category}` : `Edit ${items[form.index]?.name}`} onClose={() => setForm(null)}>
          <form onSubmit={submit} className="space-y-4">
            <label className="block"><span className={LABEL}>Name</span><input required minLength={2} maxLength={40} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className={INPUT} /></label>
            <label className="block"><span className={LABEL}>Words that belong to it <span className="font-normal text-[#546C68]">(optional)</span></span>
              <input maxLength={300} value={form.words} onChange={(event) => setForm({ ...form, words: event.target.value })} placeholder="sherwani, kurta pyjama" className={INPUT} />
              <span className="mt-1 block text-sm text-[#546C68]">Separate them with commas. Listings that use one of these words show here, even when the shop didn’t choose it.</span>
            </label>
            <fieldset><legend className={LABEL}>Picture</legend>
              <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-[#DAE5E1] p-2">
                {SUBCATEGORY_ICONS.map((name) => <button key={name} type="button" aria-label={name.replace(/([a-z])([A-Z0-9])/g, '$1 $2')} aria-pressed={form.icon === name} onClick={() => setForm({ ...form, icon: name })} className={`grid h-10 w-10 place-items-center rounded-lg ${form.icon === name ? 'bg-[#0B7268] text-white' : 'text-[#0A3B39] hover:bg-[#E3F1EC]'}`}><SubcategoryIcon name={name} size={20} /></button>)}
              </div>
            </fieldset>
            <div className="flex justify-end gap-2"><Button onClick={() => setForm(null)}>Cancel</Button><Button type="submit" tone="primary" busy={busy}>Save</Button></div>
          </form>
        </Dialog>
      )}
    </div>
  );
}
