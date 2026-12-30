'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Clock, LayoutGrid, MapPin, Mic, Package, Search, Store, Wrench } from 'lucide-react';
import { openDora } from '../ui/Controls';
import { HOME_CATEGORIES } from './categories';
import styles from './Home.module.css';

const KINDS = [
  { id: 'all', label: 'Everything', path: '/search', hint: 'Try “AC repair under ₹500”' },
  { id: 'shops', label: 'Businesses', path: '/shops', hint: 'Search shops and restaurants' },
  { id: 'products', label: 'Products', path: '/products', hint: 'Search products and brands' },
  { id: 'services', label: 'Services', path: '/services', hint: 'Search services and professionals' },
] as const;

type Option = { key: string; label: string; note?: string; href?: string; icon: typeof Store };
type Hit = { id: string; kind: 'shops' | 'products' | 'services'; title: string; subtitle: string; href: string };

const RECENT = 'needora_recent_searches';
const readRecent = (): string[] => {
  try {
    const saved = JSON.parse(localStorage.getItem(RECENT) || '[]');
    return Array.isArray(saved) ? saved.filter((x) => typeof x === 'string').slice(0, 3) : [];
  } catch {
    return [];
  }
};

export default function SearchConsole({ city, query, onQuery }: { city: string; query: string; onQuery: (value: string) => void }) {
  const router = useRouter();
  const listId = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState<(typeof KINDS)[number]>(KINDS[0]);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);
  const [remote, setRemote] = useState<{ hits: Hit[]; terms: string[] }>({ hits: [], terms: [] });
  const area = city.split(',')[0];

  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  // Live matches from the directory, a moment after typing pauses.
  useEffect(() => {
    const term = query.trim();
    if (!open || term.length < 2) {
      setRemote({ hits: [], terms: [] });
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/search?limit=4&kind=${kind.id}&q=${encodeURIComponent(term)}`, { signal: controller.signal })
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => data && setRemote({ hits: data.results || [], terms: data.suggestions || [] }))
        .catch(() => undefined);
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, kind, open]);

  const options = useMemo<Option[]>(() => {
    const term = query.trim().toLowerCase();
    if (!term) {
      return [
        ...recent.map((label) => ({ key: `r-${label}`, label, note: 'Recent', icon: Clock })),
        ...HOME_CATEGORIES.slice(0, 6 - Math.min(3, recent.length)).map((c) => ({ key: c.kind, label: c.name, note: c.detail, href: c.href, icon: LayoutGrid })),
      ];
    }
    const hits = remote.hits.map((h) => ({
      key: h.id,
      label: h.title,
      note: h.subtitle,
      href: h.href,
      icon: h.kind === 'products' ? Package : h.kind === 'services' ? Wrench : Store,
    }));
    const categories = HOME_CATEGORIES.filter((c) => c.name.toLowerCase().includes(term) || c.words.test(term))
      .slice(0, 2)
      .map((c) => ({ key: c.kind, label: c.name, note: 'Category', href: c.href, icon: LayoutGrid }));
    const used = new Set([...hits, ...categories].map((o) => o.label.toLowerCase()));
    const terms = remote.terms
      .filter((t) => !used.has(t.toLowerCase()) && t.toLowerCase() !== term)
      .slice(0, 3)
      .map((label) => ({ key: `t-${label}`, label, icon: Search }));
    return [...hits, ...categories, ...terms];
  }, [query, recent, remote]);

  const go = (raw: string) => {
    const term = raw.trim();
    if (term) {
      try {
        localStorage.setItem(RECENT, JSON.stringify([term, ...readRecent().filter((x) => x.toLowerCase() !== term.toLowerCase())].slice(0, 6)));
      } catch {
        // Searching works without storage.
      }
    }
    setOpen(false);
    // "Driver jobs" and "hiring" are about work, not a shop.
    if (/\b(jobs?|vacanc(y|ies)|hiring)\b/i.test(term)) {
      const work = term.replace(/\b(jobs?|vacanc(y|ies)|hiring|near me|in|for)\b/gi, ' ').replace(/\s+/g, ' ').trim();
      router.push(work ? `/jobs?q=${encodeURIComponent(work)}` : '/jobs');
      return;
    }
    router.push(term ? `${kind.path}?q=${encodeURIComponent(term)}` : kind.path);
  };
  const choose = (option: Option) => {
    setOpen(false);
    if (option.href) router.push(option.href);
    else go(option.label);
  };

  const expanded = open && options.length > 0;
  return (
    <div className={styles.console} ref={wrap}>
      <div className={styles.kinds} role="radiogroup" aria-label="What to search">
        {KINDS.map((item) => (
          <button key={item.id} type="button" role="radio" aria-checked={kind.id === item.id} onClick={() => setKind(item)}>
            {item.label}
          </button>
        ))}
      </div>
      <form
        role="search"
        className={styles.searchBar}
        onSubmit={(event) => {
          event.preventDefault();
          if (expanded && cursor >= 0 && options[cursor]) choose(options[cursor]);
          else go(query);
        }}
      >
        <label className={styles.searchField}>
          <Search size={20} aria-hidden="true" />
          <input
            role="combobox"
            aria-label="Search Needora"
            aria-expanded={expanded}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={expanded && cursor >= 0 ? `${listId}-${cursor}` : undefined}
            autoComplete="off"
            enterKeyHint="search"
            placeholder={kind.hint}
            value={query}
            onFocus={() => {
              setRecent(readRecent());
              setOpen(true);
            }}
            onChange={(event) => {
              onQuery(event.target.value);
              setCursor(-1);
              setOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setOpen(false);
              if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
              event.preventDefault();
              setOpen(true);
              const step = event.key === 'ArrowDown' ? 1 : -1;
              setCursor((c) => (c + step + options.length + 1) % (options.length + 1) || (step > 0 ? 0 : options.length - 1));
            }}
          />
          <button type="button" className={styles.mic} aria-label="Search by voice with Dora" title="Speak to Dora" onClick={() => window.dispatchEvent(new CustomEvent('needora_open_dora', { detail: { voice: true } }))}>
            <Mic size={18} />
          </button>
        </label>
        <button type="button" className={styles.place} aria-haspopup="dialog" aria-label={`Change location, currently ${area}`} onClick={() => window.dispatchEvent(new Event('needora_open_location'))}>
          <MapPin size={18} aria-hidden="true" />
          <span>{area}</span>
        </button>
        <button type="submit" className={styles.go}>
          Search
        </button>
      </form>
      {expanded && (
        <ul className={styles.options} id={listId} role="listbox" aria-label="Suggestions">
          {options.map((option, index) => {
            const Icon = option.icon;
            return (
              <li
                key={option.key}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={cursor === index}
                onPointerEnter={() => setCursor(index)}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{option.label}</span>
                {option.note && <small>{option.note}</small>}
              </li>
            );
          })}
        </ul>
      )}
      <button type="button" className={styles.askDora} onClick={() => openDora(query)}>
        Not sure what to search for? <b>Ask Dora</b>
      </button>
    </div>
  );
}
