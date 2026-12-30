'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LayoutGrid } from 'lucide-react';
import type { CategoryGroup } from '@/lib/catalog/categoryGroups';
import { SubcategoryIcon } from './SubcategoryRow';
import styles from './CategoryBar.module.css';

/** Tabs that fit one line on a laptop. The rest are in the panel. */
const TABS = 7;

/** One line of categories, and a panel with all of them. */
export default function CategoryBar({ groups, value, onChange }: { groups: CategoryGroup[]; value: string; onChange: (key: string) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!box.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);

  // On a phone the chosen tab may be off to the side.
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tab = strip.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (strip.current && tab) strip.current.scrollLeft = tab.offsetLeft - strip.current.offsetLeft - 24;
  }, [value, groups]);

  const first = groups.slice(0, TABS);
  const chosen = groups.find((group) => group.key === value);
  const tabs = chosen && !first.includes(chosen) ? [chosen, ...first.slice(0, TABS - 1)] : first;
  const choose = (key: string) => { onChange(key); setOpen(false); };

  return (
    <div ref={box} className={styles.box}>
      <div className={styles.bar}>
        <button ref={toggle} type="button" className={styles.all} aria-expanded={open} onClick={() => setOpen(!open)}>
          <LayoutGrid size={18} aria-hidden="true" /> <span>All categories</span> <ChevronDown size={17} aria-hidden="true" />
        </button>
        <div ref={strip} className={styles.tabs} role="group" aria-label="Choose a category">
          {[{ key: '', name: 'Everything' }, ...tabs].map((tab) => (
            <button key={tab.key || 'every'} type="button" aria-pressed={value === tab.key} onClick={() => choose(tab.key)}>{tab.name}</button>
          ))}
        </div>
      </div>
      {open && (
        <div className={styles.panel} role="group" aria-label="All categories">
          {groups.map((group) => (
            <button key={group.key} type="button" aria-pressed={value === group.key} onClick={() => choose(group.key)}>
              <SubcategoryIcon name={group.icon} size={21} />
              <span>{group.name}</span>
              {group.count > 0 && <small aria-label={`${group.count} listed`}>{group.count}</small>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
