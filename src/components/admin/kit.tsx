'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Download, Loader2, Search, X } from 'lucide-react';
import { downloadSpreadsheet } from '@/lib/exportSpreadsheet';

/** Runs an admin action. Resolves to true only when the change was saved. */
export type RunAction = (
  action: string,
  targetId: string | undefined,
  payload: Record<string, unknown>,
  confirm?: { title: string; description: string; confirmLabel?: string; destructive?: boolean }
) => Promise<boolean>;

export const INPUT =
  'block w-full rounded-lg border border-[#BFD0CB] bg-white px-3 py-2 text-base text-[#0C2422] placeholder:text-[#6B827E] focus:border-[#0B7268] focus:outline-none focus:ring-2 focus:ring-[#0B7268]/20 sm:text-sm';

const TONES = {
  primary: 'bg-[#0B7268] text-white hover:bg-[#095A54]',
  quiet: 'border border-[#BFD0CB] bg-white text-[#0A3B39] hover:border-[#0B7268] hover:bg-[#F5F8F6]',
  danger: 'border border-[#F3B8B8] bg-white text-[#B42318] hover:bg-[#FEF3F2]',
  dangerSolid: 'bg-[#B42318] text-white hover:bg-[#912018]',
};

export function Button({
  tone = 'quiet',
  busy = false,
  className = '',
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: keyof typeof TONES; busy?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      disabled={rest.disabled || busy}
      className={`inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 md:min-h-9 ${TONES[tone]} ${className}`}
    >
      {busy && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

const STATUS: Record<string, [string, 'good' | 'wait' | 'bad' | 'plain']> = {
  verified: ['Approved', 'good'], approved: ['Approved', 'good'], active: ['Active', 'good'], published: ['Live', 'good'],
  accepted: ['Accepted', 'good'], confirmed: ['Accepted', 'good'], completed: ['Completed', 'good'], delivered: ['Delivered', 'good'],
  resolved: ['Resolved', 'good'], actioned: ['Resolved', 'good'], available: ['In stock', 'good'], paid: ['Paid', 'good'],
  captured: ['Paid', 'good'], created: ['Not paid yet', 'plain'], refunded: ['Refunded', 'plain'], requested: ['New', 'wait'], en_route: ['On the way', 'plain'],
  pending: ['Waiting', 'wait'], placed: ['New', 'wait'], open: ['Open', 'wait'], under_review: ['Waiting', 'wait'], draft: ['Draft', 'plain'],
  requires_reupload: ['Needs new document', 'wait'], in_review: ['In review', 'wait'], proposed: ['Proposed', 'wait'], quoted: ['Quoted', 'wait'],
  packed: ['Packed', 'plain'], shipped: ['Shipped', 'plain'], out_for_delivery: ['Out for delivery', 'plain'],
  rejected: ['Rejected', 'bad'], suspended: ['Suspended', 'bad'], cancelled: ['Cancelled', 'bad'], declined: ['Declined', 'bad'],
  failed: ['Failed', 'bad'], deleted: ['Deleted', 'bad'], out_of_stock: ['Out of stock', 'bad'],
  archived: ['Taken down', 'plain'], dismissed: ['Dismissed', 'plain'], closed: ['Closed', 'plain'], expired: ['Expired', 'plain'],
};
const DOTS = { good: 'bg-[#0E8A6B]', wait: 'bg-[#E08700]', bad: 'bg-[#D92D20]', plain: 'bg-[#6B827E]' };

export function Status({ value }: { value?: string | null }) {
  const key = (value || 'pending').toLowerCase();
  const [label, tone] = STATUS[key] || [key.replace(/_/g, ' ').replace(/^./, (letter) => letter.toUpperCase()), 'plain' as const];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-[#2C4643]">
      <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${DOTS[tone]}`} />
      {label}
    </span>
  );
}

export const money = (value: unknown) => `₹${Number(value || 0).toLocaleString('en-IN')}`;
export const day = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
export const moment = (value?: string | null) =>
  value ? new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
export const plural = (count: number, one: string, many = `${one}s`) => `${count.toLocaleString('en-IN')} ${count === 1 ? one : many}`;
export const joined = (...parts: unknown[]) => parts.filter(Boolean).join(', ');

export function Panel({ title, note, action, className = '', children }: {
  title?: string; note?: string; action?: React.ReactNode; className?: string; children: React.ReactNode;
}) {
  return (
    <section className={`rounded-xl border border-[#DAE5E1] bg-white ${className}`}>
      {title && (
        <header className="flex flex-wrap items-start justify-between gap-3 px-5 pb-3 pt-5">
          <div>
            <h2 className="text-base font-bold text-[#0A3B39]">{title}</h2>
            {note && <p className="mt-0.5 text-sm text-[#546C68]">{note}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

/** Two lines in one cell: what it is, and the detail that tells it apart. */
export function Cell({ title, detail, image }: { title: React.ReactNode; detail?: React.ReactNode; image?: string | null }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      {image && <img src={image} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-lg bg-[#E3F1EC] object-cover" />}
      <span className="min-w-0">
        <span className="block font-semibold text-[#0C2422] [overflow-wrap:anywhere]">{title || 'Not given'}</span>
        {detail && <span className="block text-sm text-[#546C68] [overflow-wrap:anywhere]">{detail}</span>}
      </span>
    </span>
  );
}

export interface Column {
  key: string;
  label: string;
  render: (row: any) => React.ReactNode;
  /** Makes the column sortable. */
  sort?: (row: any) => string | number;
  align?: 'right';
}

export function DataTable({
  rows, columns, loading, noun, empty, search, filters, filterBy, startWith = 'all', exportAs, pageSize = 12,
}: {
  rows: any[];
  columns: Column[];
  loading?: boolean;
  /** Singular name of one row, for example "order". */
  noun: string;
  empty: string;
  search?: (row: any) => string;
  filters?: { label: string; value: string }[];
  filterBy?: (row: any) => string;
  startWith?: string;
  exportAs?: { name: string; fields: Record<string, (row: any) => unknown> };
  pageSize?: number;
}) {
  const many = noun.endsWith('y') ? `${noun.slice(0, -1)}ies` : `${noun}s`;
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(startWith);
  const [sort, setSort] = useState<{ key: string; up: boolean } | null>(null);
  const [page, setPage] = useState(0);

  const found = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return words.length && search ? rows.filter((row) => words.every((word) => search(row).toLowerCase().includes(word))) : rows;
  }, [rows, query, search]);
  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    if (filterBy) found.forEach((row) => { const key = filterBy(row); map[key] = (map[key] || 0) + 1; });
    return map;
  }, [found, filterBy]);
  const shown = useMemo(() => {
    const list = filter === 'all' || !filterBy ? found : found.filter((row) => filterBy(row) === filter);
    const by = sort && columns.find((column) => column.key === sort.key)?.sort;
    if (!by) return list;
    return [...list].sort((a, b) => {
      const [x, y] = [by(a), by(b)];
      return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * (sort!.up ? 1 : -1);
    });
  }, [found, filter, filterBy, sort, columns]);

  const pages = Math.max(1, Math.ceil(shown.length / pageSize));
  const current = Math.min(page, pages - 1);
  const visible = shown.slice(current * pageSize, (current + 1) * pageSize);

  return (
    <div className="overflow-hidden rounded-xl border border-[#DAE5E1] bg-white">
      <div className="flex flex-wrap items-center gap-3 border-b border-[#DAE5E1] p-3 sm:p-4">
        {search && (
          <label className="relative w-full sm:w-72">
            <span className="sr-only">Search {many}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#546C68]" />
            <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="Search" className={`${INPUT} !pl-9`} />
          </label>
        )}
        {filters && filterBy && (
          <div role="group" aria-label={`Filter ${many}`} className="flex flex-wrap gap-1.5">
            {[{ label: 'All', value: 'all' }, ...filters].map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={filter === option.value}
                onClick={() => { setFilter(option.value); setPage(0); }}
                className={`min-h-10 rounded-lg px-3 text-sm font-semibold transition-colors md:min-h-9 ${
                  filter === option.value ? 'bg-[#0A3B39] text-white' : 'text-[#2C4643] hover:bg-[#E3F1EC]'
                }`}
              >
                {option.label} <span className={`tabular-nums ${filter === option.value ? 'text-[#B9DFD4]' : 'text-[#546C68]'}`}>{option.value === 'all' ? found.length : counts[option.value] || 0}</span>
              </button>
            ))}
          </div>
        )}
        {exportAs && shown.length > 0 && (
          <Button
            className="sm:ml-auto"
            onClick={() => downloadSpreadsheet(exportAs.name, Object.keys(exportAs.fields), shown.map((row) => Object.values(exportAs.fields).map((read) => read(row) as string)), 'csv')}
          >
            <Download className="h-4 w-4" /> Download
          </Button>
        )}
      </div>

      {loading ? (
        <div role="status" aria-label="Loading" className="divide-y divide-[#E9F0ED]">
          {[0, 1, 2, 3].map((line) => (
            <div key={line} className="flex animate-pulse items-center gap-4 p-4">
              <span className="h-4 w-1/3 rounded bg-[#E3EDE9]" /><span className="h-4 w-1/5 rounded bg-[#EDF3F1]" /><span className="ml-auto h-4 w-16 rounded bg-[#EDF3F1]" />
            </div>
          ))}
        </div>
      ) : !visible.length ? (
        <p className="px-5 py-14 text-center text-sm text-[#546C68]">
          {rows.length ? <>Nothing matches. <button type="button" className="font-semibold text-[#0B7268] underline" onClick={() => { setQuery(''); setFilter('all'); }}>Show all {many}</button></> : empty}
        </p>
      ) : (
        // On a phone each row becomes a small card; the roles keep it a table for screen readers.
        <div className="md:overflow-x-auto">
          <table role="table" className="block w-full text-left text-sm md:table">
            <thead role="rowgroup" className="hidden bg-[#F5F8F6] md:table-header-group">
              <tr role="row">
                {columns.map((column) => (
                  <th key={column.key} role="columnheader" scope="col" aria-sort={sort?.key === column.key ? (sort.up ? 'ascending' : 'descending') : undefined}
                    className={`whitespace-nowrap px-4 py-2.5 text-sm font-semibold text-[#546C68] ${column.align === 'right' ? 'text-right' : ''}`}>
                    {column.sort ? (
                      <button type="button" className="inline-flex items-center gap-1 hover:text-[#0A3B39]" onClick={() => setSort((now) => ({ key: column.key, up: now?.key === column.key ? !now.up : true }))}>
                        {column.label}
                        {sort?.key === column.key && (sort.up ? <ArrowUp className="h-3.5 w-3.5" /> : <ArrowDown className="h-3.5 w-3.5" />)}
                      </button>
                    ) : column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody role="rowgroup" className="block divide-y divide-[#DAE5E1] md:table-row-group">
              {visible.map((row, index) => (
                <tr key={row.id || index} role="row" className="block space-y-2 px-4 py-4 transition-colors hover:bg-[#F9FBFA] md:table-row md:space-y-0 md:p-0">
                  {columns.map((column, place) => (
                    <td key={column.key} role="cell" className={`block align-middle md:table-cell md:px-4 md:py-3 ${column.align === 'right' ? 'md:text-right' : ''} ${place ? 'flex items-baseline justify-between gap-4 md:table-cell' : ''}`}>
                      {place > 0 && column.label && <span className="shrink-0 text-sm text-[#546C68] md:hidden">{column.label}</span>}
                      {place ? <span className={`min-w-0 text-right ${column.align === 'right' ? '' : 'md:text-left'}`}>{column.render(row)}</span> : column.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && !loading && (
        <footer className="flex items-center justify-between gap-3 border-t border-[#DAE5E1] px-4 py-3 text-sm text-[#546C68]">
          <span className="tabular-nums">{current * pageSize + 1} to {Math.min(shown.length, (current + 1) * pageSize)} of {shown.length}</span>
          <span className="flex gap-2">
            <Button aria-label="Previous page" disabled={!current} onClick={() => setPage(current - 1)} className="!px-2.5"><ChevronLeft className="h-4 w-4" /></Button>
            <Button aria-label="Next page" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} className="!px-2.5"><ChevronRight className="h-4 w-4" /></Button>
          </span>
        </footer>
      )}
    </div>
  );
}

/** A native dialog: it traps focus, closes on Escape and gives focus back when it closes. */
export function Dialog({ title, onClose, wide = false, footer, children }: {
  title: React.ReactNode; onClose: () => void; wide?: boolean; footer?: React.ReactNode; children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="admin-dialog-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onMouseDown={(event) => { if (event.target === ref.current) onClose(); }}
      className={`m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] ${wide ? 'max-w-3xl' : 'max-w-lg'} overflow-hidden rounded-2xl bg-white p-0 text-[#0C2422] shadow-[0_24px_60px_-20px_rgba(6,43,42,0.45)] backdrop:bg-[#062B2A]/55`}
    >
      <div className="flex max-h-[92dvh] flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-[#DAE5E1] px-5 py-4">
          <h2 id="admin-dialog-title" className="text-lg font-bold text-[#0A3B39] [overflow-wrap:anywhere]">{title}</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="-m-1.5 rounded-lg p-2.5 text-[#546C68] hover:bg-[#F5F8F6] hover:text-[#0A3B39]">
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-[#DAE5E1] px-5 py-4">{footer}</footer>}
      </div>
    </dialog>
  );
}

export function Facts({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
      {items.filter(([, value]) => value !== null && value !== undefined && value !== '').map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-[#546C68]">{label}</dt>
          <dd className="font-semibold text-[#0C2422] [overflow-wrap:anywhere]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
