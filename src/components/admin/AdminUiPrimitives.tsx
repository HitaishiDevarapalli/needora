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
  let classes = 'bg-[#F3EBDD] text-[#292D29] border-[#B99B7B]/50';
  if (
    ['active', 'published', 'verified', 'approved', 'confirmed', 'completed', 'matched', 'accepted', 'available', 'actioned', 'delivered'].includes(
      s
    )
  ) {
    classes = 'bg-[#DDE8DC] text-[#244B38] border-[#244B38]/25';
  } else if (['pending', 'in_discussion', 'review', 'draft'].includes(s)) {
    classes = 'bg-[#FFF9F0] text-[#8B6830] border-[#C49A55]/60';
  } else if (['suspended', 'rejected', 'removed', 'failed', 'cancelled', 'dismissed'].includes(s)) {
    classes = 'bg-[#f8e8e2] text-[#9b3d28] border-[#B99B7B]/50';
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border shadow-[0_2px_0_rgba(41,45,41,0.06)] ${classes}`}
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
    navy: 'bg-[#244B38] text-[#FFF9F0] border-[#C49A55]/40',
    orange: 'bg-[#C49A55] text-[#292D29] border-[#FFF9F0]/50',
    emerald: 'bg-[#DDE8DC] text-[#244B38] border-[#244B38]/20',
    sky: 'bg-[#F3EBDD] text-[#244B38] border-[#B99B7B]/50',
  }[tone];

  return (
    <button
      type="button"
      onClick={onClick}
      className="nd-3d-card w-full text-left rounded-2xl p-5 flex items-start justify-between gap-3 cursor-pointer"
    >
      <div>
        <div className="text-xs font-semibold text-[#87966A]">{label}</div>
        <div className="text-2xl font-display font-bold text-[#292D29] mt-1.5 tracking-tight">
          {value}
        </div>
        {sublabel && <div className="text-[11px] text-[#87966A] mt-1">{sublabel}</div>}
      </div>
      <div
        className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 shadow-[0_4px_0_rgba(41,45,41,0.14)] ${toneStyles}`}
      >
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
    <div className="fixed inset-0 z-50 bg-[#292D29]/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="nd-3d-surface rounded-2xl w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                destructive ? 'bg-[#f8e8e2] text-[#9b3d28]' : 'bg-[#DDE8DC] text-[#244B38]'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#292D29]">{title}</h3>
              <p className="text-xs text-[#87966A] mt-1 leading-relaxed">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 text-[#87966A] hover:text-[#292D29] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="px-4 py-2 rounded-xl border border-[#B99B7B]/50 bg-[#FFF9F0] text-xs font-semibold text-[#292D29] hover:bg-[#F3EBDD] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
              destructive
                ? 'bg-[#9b3d28] text-[#FFF9F0] hover:bg-[#7d2e1d]'
                : 'nd-3d-btn'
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
    <div className="nd-3d-surface rounded-2xl overflow-hidden">
      {/* Table Header & Controls */}
      <div className="p-5 border-b border-[#B99B7B]/35 bg-[#FFF9F0] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#292D29]">{title}</h2>
          {subtitle && <p className="text-xs text-[#87966A] mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#87966A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={searchPlaceholder}
              className="pl-8 pr-3 py-1.5 rounded-xl border border-[#B99B7B]/50 bg-white text-xs text-[#292D29] focus:outline-none focus:border-[#244B38] w-52"
            />
          </div>

          {filterOptions && filterOptions.length > 0 && (
            <select
              value={filterVal}
              onChange={(e) => {
                setFilterVal(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded-xl border border-[#B99B7B]/50 text-xs font-medium text-[#292D29] bg-white focus:outline-none focus:border-[#244B38] cursor-pointer"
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
        <div className="p-10 flex items-center justify-center gap-2 text-xs text-[#87966A]">
          <Loader2 className="w-4 h-4 animate-spin text-[#244B38]" />
          <span>Querying live database records...</span>
        </div>
      ) : pagedRows.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#DDE8DC] text-[#244B38] flex items-center justify-center mx-auto">
            <Database className="w-5 h-5" />
          </div>
          <div className="text-sm font-semibold text-[#292D29]">{emptyMessage}</div>
          {!dbConnected && (
            <p className="text-xs text-[#87966A] max-w-md mx-auto">
              Connect Supabase / PostgreSQL (`DATABASE_URL`) in environment variables to load and persist live records here.
            </p>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F3EBDD]/75 border-b border-[#B99B7B]/30 text-[11px] font-bold uppercase tracking-wider text-[#244B38]">
                {columns.map((col) => (
                  <th key={col.key} className="px-4 py-3 whitespace-nowrap">
                    {col.sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex items-center gap-1 hover:text-[#C49A55] cursor-pointer"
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
            <tbody className="divide-y divide-[#B99B7B]/20 text-xs text-[#292D29]">
              {pagedRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-[#F3EBDD]/45 transition-colors">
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
      <div className="px-5 py-3 border-t border-[#B99B7B]/30 bg-[#F3EBDD]/55 flex items-center justify-between text-xs text-[#87966A]">
        <span>
          Showing {pagedRows.length} of {processed.length} records
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="p-1.5 rounded-lg border border-[#B99B7B]/50 bg-[#FFF9F0] text-[#292D29] disabled:opacity-40 hover:bg-[#DDE8DC] cursor-pointer"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 font-semibold text-[#292D29]">
            Page {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="p-1.5 rounded-lg border border-[#B99B7B]/50 bg-[#FFF9F0] text-[#292D29] disabled:opacity-40 hover:bg-[#DDE8DC] cursor-pointer"
            aria-label="Next page"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
