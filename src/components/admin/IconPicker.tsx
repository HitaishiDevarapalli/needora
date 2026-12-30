'use client';

import { useMemo, useState } from 'react';
import { INPUT } from '@/components/admin/kit';
import { SUBCATEGORY_ICONS, SubcategoryIcon, isIcon } from '@/components/marketplace/SubcategoryRow';
import { suggestIcons } from '@/lib/catalog/categoryGroups';

const labelOf = (name: string) => name.replace(/([a-z])([A-Z0-9])/g, '$1 $2').toLowerCase();

/** Icons that suit the name come first; the rest can be searched. */
export default function IconPicker({ name, category, value, onChange }: { name: string; category?: string; value: string; onChange: (icon: string) => void }) {
  const [query, setQuery] = useState('');
  const suited = useMemo(() => {
    // "Hospital" and "Milk shop" also bring the icons with those names.
    const said = name.toLowerCase().split(/[^a-z]+/).flatMap((word) => [word, word.replace(/s$/, '')]);
    const [first, ...rest] = suggestIcons(name, category);
    const named = SUBCATEGORY_ICONS.filter((icon) => said.includes(labelOf(icon).replace(/ ?\d/g, '')));
    return [...new Set([...(first ? [first] : []), ...named, ...rest])].filter(isIcon);
  }, [name, category]);
  const found = useMemo(() => {
    const word = query.trim().toLowerCase();
    if (!word) return SUBCATEGORY_ICONS;
    const byMeaning = suggestIcons(word).filter(isIcon);
    return [...new Set([...SUBCATEGORY_ICONS.filter((icon) => labelOf(icon).includes(word)), ...byMeaning])];
  }, [query]);
  const grid = (icons: string[], label: string) => (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {icons.map((icon) => (
        <button
          key={icon} type="button" title={labelOf(icon)} aria-label={labelOf(icon)} aria-pressed={value === icon} onClick={() => onChange(icon)}
          className={`grid h-11 w-11 place-items-center rounded-lg ${value === icon ? 'bg-[#0B7268] text-white' : 'text-[#0A3B39] hover:bg-[#E3F1EC]'}`}
        ><SubcategoryIcon name={icon} size={21} /></button>
      ))}
    </div>
  );
  return (
    <fieldset className="rounded-lg border border-[#DAE5E1] p-3">
      <legend className="px-1 text-sm font-semibold text-[#0C2422]">Icon customers see</legend>
      <div className="mb-3 flex items-center gap-3">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#E3F1EC] text-[#0B7268]"><SubcategoryIcon name={value} size={27} /></span>
        <span className="text-sm text-[#546C68]">{suited.length ? 'These suit the name. Tap one to use it.' : 'Tap an icon to use it.'}</span>
      </div>
      {suited.length > 0 && grid(suited, 'Icons that suit the name')}
      <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }} placeholder="Search all icons, such as milk or car" aria-label="Search all icons" className={`${INPUT} mb-2 mt-3`} />
      <div className="max-h-40 overflow-y-auto">{found.length ? grid(found, 'All icons') : <p className="py-3 text-sm text-[#546C68]">No icon for that word. Try another.</p>}</div>
    </fieldset>
  );
}
