'use client';

import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Search,
  AlertTriangle,
  Database,
  Loader2,
  X,
} from 'lucide-react';

export function StatusBadge({ status }: { status?: string | null }) {
  const s = (status || 'pending').toLowerCase();
  let classes = 'bg-slate-100 text-slate-700 border-slate-200';
  if (
    ['active', 'published', 'verified', 'approved', 'confirmed', 'completed', 'matched', 'accepted', 'available', 'actioned', 'delivered'].includes(
      s
    )
  ) {
    classes = 'bg-emerald-50 text-emerald-700 border-emerald-200';
  } else if (['pending', 'in_discussion', 'review', 'draft'].includes(s)) {
    classes = 'bg-brand-50 text-brand-700 border-brand-200';
  } else if (['suspended', 'rejected', 'removed', 'failed', 'cancelled', 'dismissed'].includes(s)) {
    classes = 'bg-rose-50 text-rose-700 border-rose-200';
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${classes}`}
    >
      {s.replace(/_/g, ' ')}
    </span>
  );
}

interface KpiStatCardProps {
  label: string;
  value: number | string;
  sublabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: 'navy' | 'orange' | 'emerald' | 'sky';
  onClick?: () => void;
}

export function KpiStatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'navy',
  onClick,
}: KpiStatCardProps) {
  const toneStyles = {
    navy: 'bg-navy-50 text-navy-900',
    orange: 'bg-brand-50 text-brand-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    sky: 'bg-sky-50 text-sky-600',
  }[tone];

  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-card hover:border-slate-300 transition-all flex items-start justify-between gap-3 cursor-pointer"
    >
      <div>
        <div className="text-xs font-medium text-slate-500">{label}</div>
        <div className="text-2xl font-display font-bold text-navy-900 mt-1.5 tracking-tight">
          {value}
        </div>
        {sublabel && <div className="text-[11px] text-slate-500 mt-1">{sublabel}</div>}
      </div>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${toneStyles}`}>
        <Icon className="w-5 h-5" />
      </div>
    </button>
  );
}

interface ConfirmActionDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmActionDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive = true,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmActionDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-navy-950/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                destructive ? 'bg-rose-50 text-rose-600' : 'bg-brand-50 text-brand-600'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-navy-900">{title}</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 text-slate-400 hover:text-navy-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-navy-800 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`px-4 py-2 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer ${
              destructive
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-navy-900 hover:bg-brand-600'
            }`}
          >
            {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export interface DataColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

interface ReusableDataTableProps<T> {
  title: string;
  subtitle?: string;
  rows: T[];
  columns: DataColumn<T>[];
  loading?: boolean;
  emptyMessage?: string;
  dbConnected?: boolean;
  searchPlaceholder?: string;
  filterOptions?: { label: string; value: string }[];
  getFilterValue?: (row: T) => string;
  getSearchText?: (row: T) => string;
  headerAction?: React.ReactNode;
  pageSize?: number;
}

export function ReusableDataTable<T>({
  title,
  subtitle,
  rows,
  columns,
  loading = false,
  emptyMessage = 'No records found in database.',
  dbConnected = true,
  searchPlaceholder = 'Search records...',
  filterOptions,
  getFilterValue,
  getSearchText,
  headerAction,
  pageSize = 8,
}: ReusableDataTableProps<T>) {
  const [search, setSearch] = useState('');
  const [filterVal, setFilterVal] = useState('all');
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const processed = useMemo(() => {
    let result = [...rows];
    if (search.trim() && getSearchText) {
      const q = search.toLowerCase();
      result = result.filter((r) => getSearchText(r).toLowerCase().includes(q));
    }
    if (filterVal !== 'all' && getFilterValue) {
      result = result.filter((r) => getFilterValue(r).toLowerCase() === filterVal.toLowerCase());
    }
    if (sortCol) {
      const col = columns.find((c) => c.key === sortCol);
      if (col?.sortValue) {
        const getVal = col.sortValue;
        result.sort((a, b) => {
          const va = getVal(a);
          const vb = getVal(b);
          if (va < vb) return sortDir === 'asc' ? -1 : 1;
          if (va > vb) return sortDir === 'asc' ? 1 : -1;
          return 0;
        });
      }
    }
    return result;
  }, [rows, search, filterVal, sortCol, sortDir, columns, getFilterValue, getSearchText]);

  const totalPages = Math.max(1, Math.ceil(processed.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = processed.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: string) => {
    if (sortCol === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(key);
      setSortDir('asc');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Table Header & Controls */}
      <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-navy-900">{title}</h2>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={searchPlaceholder}
              className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs text-navy-900 focus:outline-none focus:border-brand-500 w-52"
            />
          </div>

          {filterOptions && filterOptions.length > 0 && (
            <select
              value={filterVal}
              onChange={(e) => {
                setFilterVal(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-navy-800 bg-white focus:outline-none focus:border-brand-500 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              {filterOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}

          {headerAction}
        </div>
      </div>

      {/* Table Body / States */}
      {loading ? (
        <div className="p-10 flex items-center justify-center gap-2 text-xs text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin text-brand-500" />
          <span>Querying live database records...</span>
        </div>
      ) : pagedRows.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <Database className="w-5 h-5" />
          </div>
          <div className="text-sm font-semibold text-navy-900">{emptyMessage}</div>
          {!dbConnected && (
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Connect Supabase / PostgreSQL (`DATABASE_URL`) in environment variables to load and persist live records here.
            </p>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {columns.map((col) => (
                  <th key={col.key} className="px-4 py-3 whitespace-nowrap">
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex items-center gap-1 hover:text-navy-900 cursor-pointer"
                      >
                        <span>{col.label}</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-navy-800">
              {pagedRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-50/70 transition-colors">
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3.5 align-middle">
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Footer */}
      <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/40 flex items-center justify-between text-xs text-slate-500">
        <span>
          Showing {pagedRows.length} of {processed.length} records
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 font-semibold text-navy-900">
            Page {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
            aria-label="Next page"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
