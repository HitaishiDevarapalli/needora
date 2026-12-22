'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Download, FileSpreadsheet, Plus, Receipt, Search, ShieldCheck, Trash2, Users } from 'lucide-react';
import { PRODUCT_CATEGORIES } from '@/data/futuristicCatalog';
import { downloadSpreadsheet } from '@/lib/exportSpreadsheet';

interface OfflineSaleRow {
  id: string;
  customer_name: string;
  customer_mobile_hash?: string | null;
  product_category: string;
  brand_model: string;
  invoice_number: string;
  purchase_date: string;
  warranty_months: number;
  created_at?: string;
}

interface ReferralRow {
  id: string;
  product_name?: string;
  referral_status?: string;
  created_at?: string;
}

function maskMobileRef(hashValue?: string | null) {
  if (!hashValue) return 'Hidden';
  const match = /:last4:(\d{4})$/.exec(hashValue);
  return match ? `******${match[1]}` : 'Verified';
}

export default function OfflineCustomerRecords() {
  const [sales, setSales] = useState<OfflineSaleRow[]>([]);
  const [referrals, setReferrals] = useState<ReferralRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');

  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    customer_name: '',
    customer_mobile: '',
    product_category: PRODUCT_CATEGORIES[0]?.name || 'Electronics',
    brand_model: '',
    invoice_number: '',
    purchase_date: today,
    warranty_months: '12',
  });

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/retailer/records', { cache: 'no-store' });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to load offline customer records.');
      setSales(body.sales || []);
      setReferrals(body.referrals || []);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load offline customer records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const handleAddSale = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/retailer/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_offline_customer',
          ...form,
          warranty_months: Number(form.warranty_months || 12),
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to save offline customer info.');
      setNotice(`Saved offline customer record for ${form.customer_name}.`);
      setForm({
        customer_name: '',
        customer_mobile: '',
        product_category: PRODUCT_CATEGORIES[0]?.name || 'Electronics',
        brand_model: '',
        invoice_number: '',
        purchase_date: today,
        warranty_months: '12',
      });
      await loadRecords();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save offline customer info.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, customerName: string) => {
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/retailer/records?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Unable to delete record.');
      setSales((current) => current.filter((row) => row.id !== id));
      setNotice(`Removed record for ${customerName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete record.');
    }
  };

  const filtered = sales.filter((row) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      row.customer_name.toLowerCase().includes(q) ||
      row.invoice_number.toLowerCase().includes(q) ||
      row.brand_model.toLowerCase().includes(q) ||
      row.product_category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 text-xs text-[#142C50]">
      <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F8FC] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#0B1830]">
              <Users className="w-3.5 h-3.5" /> Offline Walk-in &amp; POS Records
            </span>
            <h2 className="mt-2 font-display text-lg font-bold text-[#142C50]">
              Offline Customer Info &amp; Purchases
            </h2>
            <p className="text-xs text-[#64748B]">
              Record in-store walk-in customer purchases, invoices, and warranty periods. Customer mobile numbers are hashed for privacy before storage.
            </p>
          </div>
          <div className="rounded-xl bg-[#F5F8FC] border border-[#CBD5E1] px-4 py-2 text-right">
            <div className="text-[10px] uppercase tracking-wider text-[#64748B]">Saved Records</div>
            <div className="font-display text-lg font-bold text-[#0B1830]">{sales.length}</div>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-blue-800 font-medium">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="rounded-xl border border-[#C0C7D6] bg-[#EAEEF5] px-4 py-3 text-[#0B1830] font-medium">
            {notice}
          </div>
        )}

        <form onSubmit={handleAddSale} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 rounded-xl border border-[#CBD5E1] bg-[#F5F8FC] p-4">
          <label className="space-y-1">
            <span className="font-semibold text-[#142C50]">Customer Name *</span>
            <input
              required
              type="text"
              placeholder="e.g. Ramesh Kumar"
              value={form.customer_name}
              onChange={(e) => setForm((prev) => ({ ...prev, customer_name: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#0B1830]"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-[#142C50]">Customer Mobile *</span>
            <input
              required
              type="tel"
              inputMode="tel"
              minLength={10}
              maxLength={16}
              pattern="[\+\d\s\-()]{10,16}"
              placeholder="10-digit mobile number"
              value={form.customer_mobile}
              onChange={(e) => setForm((prev) => ({ ...prev, customer_mobile: e.target.value.replace(/[^\d+\s\-()]/g, '') }))}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#0B1830]"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-[#142C50]">Product Category *</span>
            <select
              value={form.product_category}
              onChange={(e) => setForm((prev) => ({ ...prev, product_category: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#0B1830]"
            >
              {PRODUCT_CATEGORIES.map((cat) => (
                <option key={cat.slug} value={cat.name}>
                  {cat.name}
                </option>
              ))}
              <option value="Home Appliances">Home Appliances</option>
              <option value="Hardware & Electrical">Hardware &amp; Electrical</option>
              <option value="Other">Other</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-[#142C50]">Product Brand &amp; Model *</span>
            <input
              required
              type="text"
              placeholder="e.g. LG 1.5T Dual Inverter AC"
              value={form.brand_model}
              onChange={(e) => setForm((prev) => ({ ...prev, brand_model: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#0B1830]"
            />
          </label>

          <label className="space-y-1">
            <span className="font-semibold text-[#142C50]">Invoice / Bill Number *</span>
            <input
              required
              type="text"
              placeholder="e.g. INV-2026-0042"
              value={form.invoice_number}
              onChange={(e) => setForm((prev) => ({ ...prev, invoice_number: e.target.value }))}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs focus:outline-none focus:border-[#0B1830]"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="font-semibold text-[#142C50]">Purchase Date *</span>
              <input
                required
                type="date"
                value={form.purchase_date}
                onChange={(e) => setForm((prev) => ({ ...prev, purchase_date: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs focus:outline-none focus:border-[#0B1830]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[#142C50]">Warranty (Mo)</span>
              <input
                required
                type="number"
                min={0}
                max={120}
                value={form.warranty_months}
                onChange={(e) => setForm((prev) => ({ ...prev, warranty_months: e.target.value }))}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs focus:outline-none focus:border-[#0B1830]"
              />
            </label>
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-between pt-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0B1830]" /> Stored permanently in your Needora store database
            </span>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1830] hover:bg-[#0B1830] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              {saving ? 'Saving Customer…' : 'Save Offline Customer'}
            </button>
          </div>
        </form>
      </div>

      <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold text-[#0B1830] flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#0B1830]" /> Walk-in Customer Directory
          </h3>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {filtered.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    downloadSpreadsheet(
                      `needora-offline-customers-${today}`,
                      ['Customer Name', 'Mobile Ref', 'Product Category', 'Brand & Model', 'Invoice Number', 'Purchase Date', 'Warranty (Months)'],
                      filtered.map((r) => [
                        r.customer_name,
                        maskMobileRef(r.customer_mobile_hash),
                        r.product_category,
                        r.brand_model,
                        r.invoice_number,
                        r.purchase_date,
                        r.warranty_months,
                      ]),
                      'csv'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B1830]/25 bg-[#F5F8FC] px-3 py-2 text-xs font-semibold text-[#0B1830] hover:bg-[#0B1830] hover:text-white transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadSpreadsheet(
                      `needora-offline-customers-${today}`,
                      ['Customer Name', 'Mobile Ref', 'Product Category', 'Brand & Model', 'Invoice Number', 'Purchase Date', 'Warranty (Months)'],
                      filtered.map((r) => [
                        r.customer_name,
                        maskMobileRef(r.customer_mobile_hash),
                        r.product_category,
                        r.brand_model,
                        r.invoice_number,
                        r.purchase_date,
                        r.warranty_months,
                      ]),
                      'excel'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1830] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0B1830] transition cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
                </button>
              </>
            )}
            <label className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, invoice, product…"
                className="w-full rounded-xl border border-[#0B1830]/20 bg-[#F5F8FC] pl-8 pr-3 py-2 text-xs text-[#0B1830] focus:outline-none focus:border-[#0B1830]"
              />
            </label>
          </div>
        </div>

        {loading ? (
          <p className="py-6 text-center text-[#64748B]">Loading offline customer records…</p>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F5F8FC] p-6 text-center text-[#64748B]">
            No offline customer records saved yet. Use the form above to record your first walk-in sale.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#CBD5E1] text-[11px] text-[#64748B]">
                  <th className="py-2.5 pr-4 font-semibold">Customer</th>
                  <th className="py-2.5 pr-4 font-semibold">Mobile Ref</th>
                  <th className="py-2.5 pr-4 font-semibold">Product &amp; Category</th>
                  <th className="py-2.5 pr-4 font-semibold">Invoice #</th>
                  <th className="py-2.5 pr-4 font-semibold">Purchase Date</th>
                  <th className="py-2.5 pr-4 font-semibold">Warranty</th>
                  <th className="py-2.5 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAECF1]">
                {filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F5F8FC]">
                    <td className="py-3 pr-4 font-semibold text-[#142C50]">{row.customer_name}</td>
                    <td className="py-3 pr-4 font-mono text-[11px] text-[#64748B]">{maskMobileRef(row.customer_mobile_hash)}</td>
                    <td className="py-3 pr-4">
                      <div className="font-medium text-[#142C50]">{row.brand_model}</div>
                      <div className="text-[11px] text-[#64748B]">{row.product_category}</div>
                    </td>
                    <td className="py-3 pr-4 font-mono text-[11px] text-[#0B1830]">{row.invoice_number}</td>
                    <td className="py-3 pr-4 text-[#64748B]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {row.purchase_date}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full bg-[#F5F8FC] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B1830]">
                        {row.warranty_months} mo
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDelete(row.id, row.customer_name)}
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-200 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-[#CBD5E1] bg-white p-6 space-y-3">
        <h3 className="font-display text-base font-bold text-[#142C50]">Service Partner Referrals</h3>
        {referrals.length === 0 ? (
          <p className="text-[#64748B]">
            No service referrals linked to offline customers yet. Referrals connected to walk-in installations or warranty service appear here automatically.
          </p>
        ) : (
          <div className="space-y-2">
            {referrals.map((row) => (
              <div key={row.id} className="flex items-center justify-between rounded-xl border border-[#CBD5E1] bg-[#F5F8FC] px-4 py-2.5">
                <span className="font-semibold text-[#142C50]">{row.product_name || 'Referred Product'}</span>
                <span className="rounded-full bg-[#F5F8FC] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B1830] capitalize">
                  {row.referral_status || 'pending'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
