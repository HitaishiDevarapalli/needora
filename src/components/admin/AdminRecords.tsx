'use client';

import IconPicker from '@/components/admin/IconPicker';
import { SubcategoryIcon } from '@/components/marketplace/SubcategoryRow';
import { categoryIcon } from '@/lib/catalog/categoryGroups';
import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import MediaUpload from '@/components/MediaUpload';
import { Button, Cell, DataTable, Dialog, INPUT, Status, day, joined, moment, money, type Column } from '@/components/admin/kit';

export type Resource = 'categories' | 'banners' | 'offers' | 'services' | 'reviews' | 'bookings' | 'payments' | 'subscriptions';
export type Ask = (question: { title: string; description: string; confirmLabel?: string; destructive?: boolean }) => Promise<boolean>;
export type Say = (text: string, bad?: boolean) => void;
type Row = Record<string, any>;

const LABEL = 'mb-1.5 block text-sm font-semibold text-[#0C2422]';
const NOUN: Record<Resource, string> = { categories: 'category', banners: 'banner', offers: 'offer', services: 'service', reviews: 'review', bookings: 'booking', payments: 'payment', subscriptions: 'subscription' };
const EMPTY: Record<Resource, string> = {
  categories: 'No categories yet. Add the first one.', banners: 'No banners yet. Add one, such as a festival sale, and it shows on the home page.', offers: 'No offers yet. Add the first one.',
  services: 'No services yet. Service partners add them from their dashboard.', reviews: 'Nothing here yet.', bookings: 'No service bookings yet.',
  payments: 'No online payments yet.', subscriptions: 'No business has subscribed yet.',
};
const REVIEW_KINDS = [['service', 'Service reviews'], ['retailer', 'Shop reviews'], ['post_comment', 'Post comments'], ['reel_comment', 'Reel comments']];
const slugOf = (name: string) => name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
/** The browser's own time, in the shape a date-time box expects. */
const localTime = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

export default function AdminRecords({ resource, type = 'product', data, ask, say }: { resource: Resource; type?: string; data: any; ask: Ask; say: Say }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [form, setForm] = useState<Row | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [kind, setKind] = useState('service');
  const comments = resource === 'reviews' && kind.endsWith('_comment');
  const url = `/api/admin/manage?resource=${comments ? 'comments' : resource}&type=${resource === 'reviews' ? kind.split('_')[0] : type}`;

  const load = useCallback(async (page = 0) => {
    const response = await fetch(`${url}&page=${page}`, { cache: 'no-store' }).catch(() => null);
    const body = await response?.json().catch(() => null);
    if (!response?.ok) { setError(body?.error || 'We couldn’t load these. Check your connection and try again.'); return; }
    setError('');
    setTotal(body.total || 0);
    setRows((now) => (page ? [...now, ...body.rows.filter((row: Row) => !now.some((old) => old.id === row.id))] : body.rows));
  }, [url]);
  useEffect(() => {
    setLoading(true);
    setRows([]);
    void load().finally(() => setLoading(false));
  }, [load]);

  const save = async (values: Row, id: string | undefined, done: string) => {
    setBusy(id || 'new');
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, values }) }).catch(() => null);
    const body = await response?.json().catch(() => null);
    if (response?.ok) {
      setForm(null);
      say(done);
      window.dispatchEvent(new Event('needora_portal_sync'));
      await load();
    } else say(body?.error || 'We couldn’t save that. Check your connection and try again.', true);
    setBusy('');
  };

  const blank = (): Row =>
    resource === 'categories' ? { name: '', slug: '', icon_name: '', category_type: type, display_order: 0, is_active: true }
      : resource === 'banners' ? { headline: '', subtext: '', image_url: '', cta_label: '', cta_href: '', placement: 'homepage_promo', is_active: true }
        : { code: '', title: '', discount_type: 'percentage', discount_value: 10, min_order_inr: 0, valid_until: null, is_active: true };
  const only = (row: Row) => Object.fromEntries(Object.entries(blank()).map(([key, value]) => [key, row[key] ?? value]));
  const editable = ['categories', 'banners', 'offers'].includes(resource);
  const iconOf = (row: Row) => { const icon = categoryIcon(row.name || '', row.icon_name); return icon === 'Store' ? 'Storefront' : icon; };
  const set = (patch: Row) => setForm((now) => ({ ...now, ...patch }));
  const text = (key: string, label: string, options: { type?: string; optional?: boolean; hint?: string; wide?: boolean } = {}) => (
    <label className={options.wide ? 'sm:col-span-2' : ''}>
      <span className={LABEL}>{label}{options.optional && <span className="font-normal text-[#546C68]"> (optional)</span>}</span>
      <input
        type={options.type || 'text'} required={!options.optional} min={options.type === 'number' ? 0 : undefined} step={options.type === 'number' ? 'any' : undefined}
        value={form?.[key] ?? ''} className={INPUT}
        onChange={(event) => {
          const value = options.type === 'number' ? Number(event.target.value) : key === 'code' ? event.target.value.toUpperCase().replace(/\s/g, '') : event.target.value;
          if (key === 'slug') setSlugTouched(true);
          set({ [key]: value, ...(key === 'name' && !form?.id && !slugTouched ? { slug: slugOf(event.target.value) } : {}) });
        }}
      />
      {options.hint && <span className="mt-1 block text-sm text-[#546C68]">{options.hint}</span>}
    </label>
  );

  const find = (list: any[] | undefined, id: string) => list?.find((item) => item.id === id);
  const partner = (id: string) => find(data?.providers, id)?.providerName || 'Partner removed';
  const shop = (id: string) => (find(data?.retailers, id) || find(data?.shops, id))?.businessName || 'Shop removed';
  const person = (id: string) => find(data?.customers, id)?.name;
  const live = (row: Row) => <Status value={row.is_active ? 'published' : 'draft'} />;
  const status: Column = { key: 'status', label: 'Status', render: live };
  const edit: Column = {
    key: 'actions', label: '', align: 'right', render: (row) => (
      <span className="inline-flex gap-2">
        <Button onClick={() => { setSlugTouched(true); setForm({ ...only(row), id: row.id }); }}>Edit</Button>
        <Button
          tone={row.is_active ? 'danger' : 'primary'} busy={busy === row.id}
          onClick={async () => {
            if (row.is_active && !(await ask({ title: `Hide ${row.name || row.headline || row.title}?`, description: 'It stops showing on Needora. You can show it again any time.', confirmLabel: 'Hide', destructive: true }))) return;
            await save({ ...only(row), is_active: !row.is_active }, row.id, row.is_active ? 'Hidden from the website.' : 'Now showing on the website.');
          }}
        >{row.is_active ? 'Hide' : 'Show'}</Button>
      </span>
    ),
  };

  const columns: Record<Resource, Column[]> = {
    categories: [
      { key: 'name', label: 'Category', sort: (row) => row.name, render: (row) => <span className="flex items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#E3F1EC] text-[#0B7268]"><SubcategoryIcon name={categoryIcon(row.name, row.icon_name)} size={21} /></span><Cell title={row.name} detail={row.slug} /></span> },
      { key: 'order', label: 'Position', align: 'right', sort: (row) => row.display_order, render: (row) => row.display_order },
      status, edit,
    ],
    banners: [
      { key: 'headline', label: 'Banner', render: (row) => <Cell image={row.image_url} title={row.headline} detail={row.subtext} /> },
      { key: 'button', label: 'Button', render: (row) => (row.cta_label ? joined(row.cta_label, row.cta_href) : 'None') },
      status, edit,
    ],
    offers: [
      { key: 'title', label: 'Offer', sort: (row) => row.title, render: (row) => <Cell title={row.title} detail={row.code} /> },
      { key: 'discount', label: 'Discount', render: (row) => (row.discount_type === 'percentage' ? `${row.discount_value}% off` : `${money(row.discount_value)} off`) },
      { key: 'min', label: 'Minimum order', align: 'right', render: (row) => (Number(row.min_order_inr) ? money(row.min_order_inr) : 'None') },
      { key: 'until', label: 'Ends', render: (row) => (row.valid_until ? moment(row.valid_until) : 'No end date') },
      status, edit,
    ],
    services: [
      { key: 'name', label: 'Service', sort: (row) => row.service_name, render: (row) => <Cell image={row.image_paths?.[0]?.startsWith?.('http') ? row.image_paths[0] : null} title={row.service_name} detail={joined(row.category, row.sub_category)} /> },
      { key: 'by', label: 'Service partner', render: (row) => partner(row.provider_id) },
      { key: 'price', label: 'Price', align: 'right', sort: (row) => Number(row.price_inr), render: (row) => <span className="font-semibold tabular-nums">{money(row.price_inr)}</span> },
      { key: 'status', label: 'Status', render: (row) => <Status value={row.is_active || row.moderation_status !== 'published' ? row.moderation_status : 'archived'} /> },
      {
        key: 'actions', label: '', align: 'right', render: (row) => {
          const on = row.is_active && ['published', 'approved'].includes(row.moderation_status);
          return (
            <span className="inline-flex gap-2">
              {!on && <Button tone="primary" busy={busy === row.id} onClick={() => void save({ moderation_status: 'published', is_active: true }, row.id, `${row.service_name} is live.`)}>{row.moderation_status === 'pending' ? 'Approve' : 'Put back'}</Button>}
              {(on || row.moderation_status === 'pending') && (
                <Button tone="danger" disabled={busy === row.id} onClick={async () => {
                  if (await ask({ title: `${on ? 'Take down' : 'Reject'} ${row.service_name}?`, description: 'Customers can’t see or book it.', confirmLabel: on ? 'Take down' : 'Reject', destructive: true })) await save({ moderation_status: 'rejected', is_active: false }, row.id, `${row.service_name} is no longer shown.`);
                }}>{on ? 'Take down' : 'Reject'}</Button>
              )}
            </span>
          );
        },
      },
    ],
    reviews: comments
      ? [
        { key: 'text', label: 'Comment', render: (row) => <Cell title={row.comment_text} detail={person(row.user_id)} /> },
        { key: 'when', label: 'Posted', sort: (row) => String(row.created_at), render: (row) => moment(row.created_at) },
        {
          key: 'actions', label: '', align: 'right', render: (row) => row.comment_text !== '[Removed by moderator]' && (
            <Button tone="danger" busy={busy === row.id} onClick={async () => {
              if (await ask({ title: 'Remove this comment?', description: 'Its words are replaced with “Removed by moderator”. You can’t undo this.', confirmLabel: 'Remove', destructive: true })) await save({ comment_text: '[Removed by moderator]' }, row.id, 'Comment removed.');
            }}>Remove</Button>
          ),
        },
      ]
      : [
        { key: 'text', label: 'Review', render: (row) => <Cell title={row.review_text || 'Rating only'} detail={joined(person(row.customer_id), row.provider_id ? partner(row.provider_id) : shop(row.retailer_id))} /> },
        { key: 'rating', label: 'Rating', align: 'right', sort: (row) => row.rating, render: (row) => `${row.rating} of 5` },
        { key: 'when', label: 'Posted', sort: (row) => String(row.created_at), render: (row) => day(row.created_at) },
        { key: 'status', label: 'Status', render: (row) => <Status value={row.is_approved ? 'published' : 'pending'} /> },
        { key: 'actions', label: '', align: 'right', render: (row) => <Button tone={row.is_approved ? 'danger' : 'primary'} busy={busy === row.id} onClick={() => void save({ is_approved: !row.is_approved }, row.id, row.is_approved ? 'Review hidden.' : 'Review is live.')}>{row.is_approved ? 'Hide' : 'Approve'}</Button> },
      ],
    bookings: [
      { key: 'service', label: 'Service', render: (row) => <Cell title={find(data?.services, row.service_id)?.name || 'Service visit'} detail={partner(row.provider_id)} /> },
      { key: 'customer', label: 'Customer', render: (row) => <Cell title={row.customer_name} detail={joined(row.customer_phone, row.service_address)} /> },
      { key: 'visit', label: 'Visit', sort: (row) => String(row.appointment_date), render: (row) => <Cell title={day(row.appointment_date)} detail={row.time_slot} /> },
      { key: 'amount', label: 'Amount', align: 'right', render: (row) => (row.final_amount_inr ? money(row.final_amount_inr) : 'Not set') },
      { key: 'status', label: 'Status', render: (row) => <Status value={row.status} /> },
    ],
    payments: [
      { key: 'order', label: 'For', render: (row) => <Cell title={find(data?.orders, row.order_id)?.orderNumber || (row.order_id ? 'Order' : 'Subscription')} detail={person(row.customer_id)} /> },
      { key: 'ref', label: 'Payment reference', render: (row) => <span className="[overflow-wrap:anywhere]">{row.gateway_payment_id || row.gateway_order_id || 'None yet'}</span> },
      { key: 'when', label: 'Date', sort: (row) => String(row.created_at), render: (row) => moment(row.created_at) },
      { key: 'amount', label: 'Amount', align: 'right', sort: (row) => Number(row.amount_inr), render: (row) => <span className="font-semibold tabular-nums">{money(row.amount_inr)}</span> },
      { key: 'status', label: 'Status', render: (row) => <Status value={row.status} /> },
    ],
    subscriptions: [
      { key: 'shop', label: 'Business', render: (row) => <Cell title={row.retailer_id ? shop(row.retailer_id) : partner(row.provider_id)} detail={row.razorpay_subscription_id} /> },
      { key: 'from', label: 'Started', render: (row) => day(row.current_period_start || row.created_at) },
      { key: 'to', label: 'Renews or ends', render: (row) => day(row.current_period_end) || 'Not set' },
      { key: 'status', label: 'Status', render: (row) => <Status value={row.status === 'active' && row.current_period_end && new Date(row.current_period_end) < new Date() ? 'expired' : row.status} /> },
    ],
  };
  const exportFields: Partial<Record<Resource, Record<string, (row: any) => unknown>>> = {
    bookings: { Service: (row) => find(data?.services, row.service_id)?.name, 'Service partner': (row) => partner(row.provider_id), Customer: (row) => row.customer_name, Phone: (row) => row.customer_phone, Address: (row) => row.service_address, Date: (row) => row.appointment_date, Time: (row) => row.time_slot, Status: (row) => row.status, Payment: (row) => row.payment_status, Amount: (row) => row.final_amount_inr },
    payments: { Order: (row) => find(data?.orders, row.order_id)?.orderNumber, Reference: (row) => row.gateway_payment_id || row.gateway_order_id, Date: (row) => row.created_at, Amount: (row) => row.amount_inr, Status: (row) => row.status },
  };
  const statuses = ['bookings', 'payments', 'subscriptions'].includes(resource) ? [...new Set(rows.map((row) => String(row.status)))] : [];

  return (
    <>
      {(editable || resource === 'reviews') && (
        <div className="mb-4 flex flex-wrap justify-end gap-2">
          {resource === 'reviews' && (
            <label className="mr-auto flex items-center gap-3 text-sm font-semibold text-[#0C2422]">Show
              <select value={kind} onChange={(event) => setKind(event.target.value)} className={`${INPUT} !w-auto`}>{REVIEW_KINDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
            </label>
          )}
          {editable && <Button tone="primary" onClick={() => { setSlugTouched(false); setForm(blank()); }}><Plus className="h-4 w-4" /> New {NOUN[resource]}</Button>}
        </div>
      )}
      {error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F3B8B8] bg-[#FEF3F2] px-5 py-4 text-sm font-semibold text-[#912018]">{error}<Button onClick={() => void load()}>Try again</Button></div>
      ) : (
        <DataTable
          key={kind}
          rows={rows} columns={columns[resource]} loading={loading} noun={comments ? 'comment' : NOUN[resource]} empty={EMPTY[resource]}
          search={(row) => [row.name, row.slug, row.headline, row.title, row.code, row.service_name, row.category, row.review_text, row.comment_text, row.customer_name, row.customer_phone, row.service_address, row.gateway_payment_id, row.gateway_order_id, row.provider_id && partner(row.provider_id), row.retailer_id && shop(row.retailer_id), row.order_id && find(data?.orders, row.order_id)?.orderNumber].filter(Boolean).join(' ')}
          filters={statuses.length > 1 ? statuses.map((value) => ({ value, label: value.replace(/_/g, ' ').replace(/^./, (letter) => letter.toUpperCase()) })) : undefined}
          filterBy={statuses.length > 1 ? (row) => String(row.status) : undefined}
          exportAs={exportFields[resource] && { name: `needora-${resource}`, fields: exportFields[resource]! }}
        />
      )}
      {!loading && !error && rows.length < total && (
        <p className="mt-4 flex items-center justify-center gap-3 text-sm text-[#546C68]">Showing the newest {rows.length} of {total.toLocaleString('en-IN')}
          <Button busy={more} onClick={async () => { setMore(true); await load(Math.floor(rows.length / 50)); setMore(false); }}>Load more</Button>
        </p>
      )}
      {form && (
        <Dialog wide title={`${form.id ? 'Edit' : 'New'} ${NOUN[resource]}`} onClose={() => setForm(null)}>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void save(resource === 'categories' ? { ...only(form), icon_name: iconOf(form) } : only(form), form.id, 'Saved.'); }}>
            {resource === 'categories' && <>{text('name', 'Name')}{text('slug', 'Web address', { hint: 'Small letters, numbers and hyphens.' })}{text('display_order', 'Position', { type: 'number', hint: 'Lower numbers show first.' })}<div className="sm:col-span-2"><IconPicker name={form.name} value={iconOf(form)} onChange={(icon) => set({ icon_name: icon })} /></div></>}
            {resource === 'banners' && (
              <>
                {text('headline', 'Headline', { wide: true })}{text('subtext', 'Text under it', { optional: true, wide: true })}
                {text('cta_label', 'Button text', { optional: true })}{text('cta_href', 'Button opens', { optional: true, hint: 'A page on Needora, such as /products.' })}
                <div className="space-y-3 sm:col-span-2">
                  <MediaUpload label="Picture" shape="banner" onUploaded={({ url: image }) => set({ image_url: image })} />
                  {form.image_url && <img src={form.image_url} alt="The banner’s picture" className="h-36 w-full rounded-lg object-cover" />}
                </div>
              </>
            )}
            {resource === 'offers' && (
              <>
                {text('title', 'Name of the offer')}{text('code', 'Code customers type')}
                <label><span className={LABEL}>Kind of discount</span><select value={form.discount_type} onChange={(event) => set({ discount_type: event.target.value })} className={INPUT}><option value="percentage">Percentage</option><option value="flat">Fixed amount</option></select></label>
                {text('discount_value', form.discount_type === 'percentage' ? 'Percent off' : 'Rupees off', { type: 'number' })}
                {text('min_order_inr', 'Smallest order it works on (₹)', { type: 'number' })}
                <label><span className={LABEL}>Ends <span className="font-normal text-[#546C68]">(optional)</span></span><input type="datetime-local" value={localTime(form.valid_until)} onChange={(event) => set({ valid_until: event.target.value ? new Date(event.target.value).toISOString() : null })} className={INPUT} /></label>
              </>
            )}
            <label className="flex items-center gap-3 text-sm font-semibold sm:col-span-2"><input type="checkbox" checked={Boolean(form.is_active)} onChange={(event) => set({ is_active: event.target.checked })} className="h-5 w-5 accent-[#0B7268]" /> Show on the website</label>
            <div className="flex justify-end gap-2 sm:col-span-2"><Button onClick={() => setForm(null)}>Cancel</Button><Button type="submit" tone="primary" busy={Boolean(busy)}>Save</Button></div>
          </form>
        </Dialog>
      )}
    </>
  );
}
