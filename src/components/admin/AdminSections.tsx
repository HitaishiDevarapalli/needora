'use client';

import AgreementText from '@/components/agreements/AgreementText';
import { cleanSlug } from '@/lib/urls';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Play, Plus, Send } from 'lucide-react';
import PartnerTable from '@/components/admin/PartnerReview';
import OrderSteps from '@/components/orders/OrderSteps';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
import MediaUpload from '@/components/MediaUpload';
import { Button, Cell, DataTable, Dialog, Facts, INPUT, Panel, Status, day, joined, moment, money, plural, type RunAction } from '@/components/admin/kit';
import { orderActions } from '@/lib/partner-navigation';
import { ADMIN_ROLE_DESCRIPTIONS, ADMIN_ROLE_LABELS, canPerformAdminAction, type AdminModuleId, type AdminRoleKey } from '@/lib/admin/rbac';

export interface SectionProps {
  data: any;
  loading: boolean;
  admin: { userId: string; name: string; email: string; role: AdminRoleKey };
  run: RunAction;
  /** Reloads the records quietly. */
  refresh: () => Promise<void>;
}

const LABEL = 'mb-1.5 block text-sm font-semibold text-[#0C2422]';
const PAYMENT: Record<string, string> = { cod: 'Cash on delivery', in_store_pickup: 'Pays at the store', card: 'Card online', upi: 'UPI', netbanking: 'Net banking' };

/* ---------- Orders ---------- */

function OrderDialog({ order, admin, run, onClose }: { order: any; onClose: () => void } & Pick<SectionProps, 'admin' | 'run'>) {
  const [busy, setBusy] = useState('');
  const actions = canPerformAdminAction(admin.role, 'admin_update_order_status') ? orderActions(order.status, order.paymentMethod) : [];
  return (
    <Dialog
      wide
      title={`Order ${order.orderNumber}`}
      onClose={onClose}
      footer={actions.length > 0 && actions.map((action) => {
        const stop = ['rejected', 'cancelled'].includes(action.status);
        return (
          <Button
            key={action.status}
            tone={stop ? 'danger' : 'primary'}
            className={stop ? 'order-first' : ''}
            disabled={Boolean(busy)}
            busy={busy === action.status}
            onClick={async () => {
              setBusy(action.status);
              await run('admin_update_order_status', order.id, { status: action.status }, stop
                ? { title: 'Cancel this order?', description: `${order.customerName || 'The customer'} and ${order.shopName || 'the shop'} will see it as cancelled, and the items go back into stock.`, confirmLabel: 'Cancel order', destructive: true }
                : undefined);
              setBusy('');
            }}
          >
            {stop ? 'Cancel order' : action.label}
          </Button>
        );
      })}
    >
      <div className="space-y-6">
        <OrderSteps status={order.status} pickup={order.paymentMethod === 'in_store_pickup'} />
        <Facts
          items={[
            ['Shop', order.shopName],
            ['Customer', order.customerName],
            ['Phone', order.customerPhone && <a className="text-[#0B7268] underline underline-offset-4" href={`tel:${order.customerPhone}`}>{order.customerPhone}</a>],
            ['Address', joined(order.address, order.city)],
            ['Payment', joined(PAYMENT[order.paymentMethod], order.paymentStatus === 'paid' ? (order.status === 'cancelled' ? 'paid, then cancelled. Return the payment in Razorpay' : 'paid') : order.paymentStatus === 'refunded' ? 'refunded' : 'not paid yet')],
            ['Placed', moment(order.createdAt)],
          ]}
        />
        <table className="w-full text-sm">
          <caption className="mb-2 text-left font-bold text-[#0A3B39]">Items</caption>
          <tbody>
            {order.items.map((item: any, index: number) => (
              <tr key={index} className="border-t border-[#E9F0ED]"><td className="py-2 pr-4">{item.quantity} × {item.name}</td><td className="text-right tabular-nums">{money(item.price * item.quantity)}</td></tr>
            ))}
            <tr className="border-t border-[#BFD0CB] font-bold"><td className="py-2">Total</td><td className="text-right tabular-nums">{money(order.totalAmount)}</td></tr>
          </tbody>
        </table>
        {order.history.length > 0 && (
          <div>
            <h3 className="mb-2 font-bold text-[#0A3B39]">What happened</h3>
            <ol className="space-y-1.5 text-sm">
              {order.history.map((entry: any, index: number) => (
                <li key={index} className="flex justify-between gap-4"><Status value={entry.status} /><span className="text-[#546C68]">{moment(entry.createdAt)}</span></li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </Dialog>
  );
}

function Orders({ data, loading, admin, run }: SectionProps) {
  const [open, setOpen] = useState<string | null>(null);
  const rows = data?.orders || [];
  const order = rows.find((row: any) => row.id === open);
  const stage = (status: string) => (status === 'placed' ? 'new' : ['delivered', 'cancelled'].includes(status) ? status : 'progress');
  return (
    <>
      <DataTable
        rows={rows}
        loading={loading}
        noun="order"
        empty="No orders yet. They appear here as soon as a customer checks out."
        filters={[{ label: 'New', value: 'new' }, { label: 'In progress', value: 'progress' }, { label: 'Delivered', value: 'delivered' }, { label: 'Cancelled', value: 'cancelled' }]}
        filterBy={(row) => stage(row.status)}
        search={(row) => [row.orderNumber, row.customerName, row.customerPhone, row.shopName, row.city].join(' ')}
        exportAs={{ name: 'needora-orders', fields: { Order: (row) => row.orderNumber, Shop: (row) => row.shopName, Customer: (row) => row.customerName, Phone: (row) => row.customerPhone, City: (row) => row.city, Total: (row) => row.totalAmount, Payment: (row) => row.paymentMethod, Paid: (row) => row.paymentStatus, Status: (row) => row.status, Placed: (row) => row.createdAt } }}
        columns={[
          { key: 'order', label: 'Order', render: (row) => <Cell title={row.shopName || 'Shop removed'} detail={row.orderNumber} /> },
          { key: 'customer', label: 'Customer', render: (row) => <Cell title={row.customerName} detail={joined(row.customerPhone, row.city)} /> },
          { key: 'placed', label: 'Placed', sort: (row) => String(row.createdAt), render: (row) => moment(row.createdAt) },
          { key: 'total', label: 'Total', align: 'right', sort: (row) => row.totalAmount, render: (row) => <span className="font-semibold tabular-nums">{money(row.totalAmount)}</span> },
          { key: 'status', label: 'Status', render: (row) => <Status value={row.status} /> },
          { key: 'open', label: '', align: 'right', render: (row) => <Button aria-label={`Open order ${row.orderNumber}`} onClick={() => setOpen(row.id)}>Open</Button> },
        ]}
      />
      {order && <OrderDialog order={order} admin={admin} run={run} onClose={() => setOpen(null)} />}
    </>
  );
}

/* ---------- People ---------- */

function Customers({ data, loading, admin, run }: SectionProps) {
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const rows = data?.customers || [];
  const row = rows.find((item: any) => item.id === open);
  const change = async (...args: Parameters<RunAction>) => { setBusy(true); await run(...args); setBusy(false); };
  return (
    <>
      <DataTable
        rows={rows}
        loading={loading}
        noun="customer"
        empty="No one has signed up yet."
        filters={[{ label: 'Active', value: 'active' }, { label: 'Suspended', value: 'suspended' }, { label: 'Deleted', value: 'deleted' }]}
        filterBy={(item) => item.status}
        search={(item) => [item.name, item.email, item.phone, item.city, item.role].join(' ')}
        exportAs={{ name: 'needora-customers', fields: { Name: (item) => item.name, Email: (item) => item.email, Phone: (item) => item.phone, City: (item) => item.city, Account: (item) => item.role, Status: (item) => item.status, Joined: (item) => day(item.createdAt) } }}
        columns={[
          { key: 'name', label: 'Name', sort: (item) => item.name || '', render: (item) => <Cell title={item.name} detail={item.email} /> },
          { key: 'phone', label: 'Phone', render: (item) => item.phone || 'Not given' },
          { key: 'role', label: 'Account', sort: (item) => item.role, render: (item) => item.role },
          { key: 'activity', label: 'Activity', sort: (item) => item.ordersCount, render: (item) => `${plural(item.ordersCount, 'order')}, ${plural(item.enquiriesCount, 'enquiry', 'enquiries')}` },
          { key: 'joined', label: 'Joined', sort: (item) => String(item.createdAt), render: (item) => day(item.createdAt) },
          { key: 'status', label: 'Status', render: (item) => <Status value={item.status} /> },
          { key: 'open', label: '', align: 'right', render: (item) => <Button aria-label={`Open ${item.name}`} onClick={() => setOpen(item.id)}>Open</Button> },
        ]}
      />
      {row && (
        <Dialog
          title={row.name || row.email}
          onClose={() => setOpen(null)}
          footer={canPerformAdminAction(admin.role, 'toggle_user_status') && row.id !== admin.userId && row.status !== 'deleted' && (
            <>
              <Button tone="danger" className="mr-auto" disabled={busy} onClick={() => void change('delete_user', row.id, {}, { title: `Delete ${row.name || row.email}?`, description: 'Their account closes and they can’t sign in. Their past orders stay on record. You can’t undo this here.', confirmLabel: 'Delete account', destructive: true })}>Delete account</Button>
              {row.status === 'active'
                ? <Button tone="danger" disabled={busy} onClick={() => void change('toggle_user_status', row.id, { status: 'suspended' }, { title: `Suspend ${row.name || row.email}?`, description: 'They can’t order, book or post until you bring them back.', confirmLabel: 'Suspend', destructive: true })}>Suspend</Button>
                : <Button tone="primary" disabled={busy} onClick={() => void change('toggle_user_status', row.id, { status: 'active' })}>Bring back</Button>}
            </>
          )}
        >
          <Facts items={[['Status', <Status key="s" value={row.status} />], ['Account', row.role], ['Email', row.email], ['Phone', row.phone], ['City', row.city], ['Language', row.language], ['Orders', String(row.ordersCount)], ['Enquiries', String(row.enquiriesCount)], ['Joined', day(row.createdAt)]]} />
        </Dialog>
      )}
    </>
  );
}

function Places({ data, loading }: SectionProps) {
  const pins = (data?.mapPins || []).filter((pin: any) => pin.latitude && pin.longitude);
  return (
    <div className="space-y-5">
      <Panel title="Where partners are" note={loading ? undefined : `${plural(pins.length, 'shop or service partner', 'shops and service partners')} on the map`}>
        <div className="px-5 pb-5">
          <GoogleMapsView
            mode="directory"
            heightClass="h-[420px]"
            markers={pins.map((pin: any) => ({ id: pin.id, name: pin.name, category: pin.category, address: pin.address, city: pin.city, latitude: pin.latitude, longitude: pin.longitude, href: pin.providerName ? '/services' : `/shops/${pin.id}` }))}
          />
        </div>
      </Panel>
      <DataTable
        rows={data?.locations || []}
        loading={loading}
        noun="area"
        empty="Areas appear here once shops and service partners join."
        search={(row) => joined(row.city, row.locality)}
        columns={[
          { key: 'city', label: 'City', sort: (row) => row.city, render: (row) => <Cell title={row.city} detail={row.locality} /> },
          { key: 'shops', label: 'Shops', align: 'right', sort: (row) => row.shops, render: (row) => row.shops },
          { key: 'providers', label: 'Service partners', align: 'right', sort: (row) => row.providers, render: (row) => row.providers },
        ]}
      />
    </div>
  );
}

/* ---------- Catalogue ---------- */

function Products({ data, loading, admin, run }: SectionProps) {
  const [busy, setBusy] = useState('');
  const allowed = canPerformAdminAction(admin.role, 'update_product_status');
  const set = async (row: any, listingStatus: string) => {
    setBusy(row.id);
    await run('update_product_status', row.id, { listingStatus }, listingStatus === 'published' ? undefined : {
      title: `Take down ${row.name}?`, description: `Customers can no longer see it or buy it from ${row.retailerName || 'this shop'}.`, confirmLabel: 'Take down', destructive: true,
    });
    setBusy('');
  };
  const group = (status: string) => (['published', 'approved'].includes(status) ? 'live' : ['pending', 'draft', 'flagged'].includes(status) ? 'pending' : 'down');
  return (
    <DataTable
      rows={data?.products || []}
      loading={loading}
      noun="product"
      empty="No products yet. Shops add them from their dashboard."
      filters={[{ label: 'Live', value: 'live' }, { label: 'Waiting', value: 'pending' }, { label: 'Taken down', value: 'down' }]}
      filterBy={(row) => group(row.listingStatus)}
      search={(row) => [row.name, row.brand, row.retailerName, row.category].join(' ')}
      exportAs={{ name: 'needora-products', fields: { Product: (row) => row.name, Brand: (row) => row.brand, Shop: (row) => row.retailerName, Category: (row) => row.category, Price: (row) => row.price, Stock: (row) => row.stockQuantity, Status: (row) => row.listingStatus } }}
      columns={[
        { key: 'name', label: 'Product', sort: (row) => row.name, render: (row) => <Cell image={row.images?.[0]?.media?.url} title={group(row.listingStatus) === 'live' ? <Link href={`/products/${cleanSlug(row.slug || row.id)}`} target="_blank" className="hover:underline">{row.name}</Link> : row.name} detail={joined(row.brand, row.category, row.subcategory)} /> },
        { key: 'shop', label: 'Shop', sort: (row) => row.retailerName || '', render: (row) => row.retailerName || 'Shop removed' },
        { key: 'price', label: 'Price', align: 'right', sort: (row) => row.price, render: (row) => <span className="font-semibold tabular-nums">{money(row.price)}</span> },
        { key: 'stock', label: 'Stock', align: 'right', sort: (row) => row.stockQuantity || 0, render: (row) => row.availabilityStatus === 'available' ? `${row.stockQuantity ?? 'In stock'}` : <Status value="out_of_stock" /> },
        { key: 'status', label: 'Status', render: (row) => <Status value={row.listingStatus} /> },
        { key: 'actions', label: '', align: 'right', render: (row) => allowed && (
          <span className="inline-flex gap-2">
            {group(row.listingStatus) !== 'live' && <Button tone="primary" busy={busy === row.id} onClick={() => void set(row, 'published')}>{group(row.listingStatus) === 'down' ? 'Put back' : 'Approve'}</Button>}
            {group(row.listingStatus) !== 'down' && <Button tone="danger" disabled={busy === row.id} onClick={() => void set(row, 'rejected')}>{group(row.listingStatus) === 'live' ? 'Take down' : 'Reject'}</Button>}
          </span>
        ) },
      ]}
    />
  );
}

function Reels({ data, loading, admin, run }: SectionProps) {
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState('');
  const rows = data?.reels || [];
  const reel = rows.find((row: any) => row.id === open);
  const live = (status: string) => ['published', 'approved'].includes(status);
  const group = (status: string) => (live(status) ? 'live' : ['pending', 'draft', 'flagged'].includes(status) ? 'pending' : 'down');
  const set = async (publicationStatus: string, confirm?: Parameters<RunAction>[3]) => {
    setBusy(publicationStatus);
    if (await run('moderate_reel', reel.id, { publicationStatus }, confirm)) setOpen(null);
    setBusy('');
  };
  return (
    <>
      <DataTable
        key={loading ? 'loading' : 'ready'}
        rows={rows}
        loading={loading}
        noun="reel"
        empty="No reels yet. Shops and service partners add them from their dashboards."
        filters={[{ label: 'Waiting', value: 'pending' }, { label: 'Live', value: 'live' }, { label: 'Taken down', value: 'down' }]}
        filterBy={(row) => group(row.publicationStatus)}
        startWith={rows.some((row: any) => group(row.publicationStatus) === 'pending') ? 'pending' : 'all'}
        search={(row) => [row.caption, row.businessName].join(' ')}
        columns={[
          { key: 'reel', label: 'Reel', render: (row) => <Cell image={row.thumbnailUrl} title={row.caption || 'No caption'} detail={row.businessName || 'Business removed'} /> },
          { key: 'type', label: 'About', render: (row) => ({ shop: 'Shop', product: 'Product', service: 'Service' } as Record<string, string>)[row.reelType] },
          { key: 'likes', label: 'Likes', align: 'right', sort: (row) => row.likes || 0, render: (row) => (row.likes || 0).toLocaleString('en-IN') },
          { key: 'added', label: 'Added', sort: (row) => String(row.createdAt), render: (row) => day(row.createdAt) },
          { key: 'status', label: 'Status', render: (row) => <Status value={row.publicationStatus} /> },
          { key: 'open', label: '', align: 'right', render: (row) => <Button aria-label={`Watch ${row.caption || 'reel'}`} onClick={() => setOpen(row.id)}><Play className="h-4 w-4" /> Watch</Button> },
        ]}
      />
      {reel && (
        <Dialog
          title={reel.businessName || 'Reel'}
          onClose={() => setOpen(null)}
          footer={canPerformAdminAction(admin.role, 'moderate_reel') && (
            <>
              {group(reel.publicationStatus) !== 'down' && (
                <Button tone="danger" disabled={Boolean(busy)} onClick={() => void set(live(reel.publicationStatus) ? 'removed' : 'rejected', { title: live(reel.publicationStatus) ? 'Take down this reel?' : 'Reject this reel?', description: `${reel.businessName || 'The business'}’s reel won’t show on Needora.`, confirmLabel: live(reel.publicationStatus) ? 'Take down' : 'Reject', destructive: true })}>
                  {live(reel.publicationStatus) ? 'Take down' : 'Reject'}
                </Button>
              )}
              {!live(reel.publicationStatus) && <Button tone="primary" busy={busy === 'published'} onClick={() => void set('published')}>{group(reel.publicationStatus) === 'down' ? 'Put back' : 'Approve'}</Button>}
            </>
          )}
        >
          <div className="space-y-4">
            {reel.playbackUrl
              ? <video key={reel.id} src={reel.playbackUrl} poster={reel.thumbnailUrl || undefined} controls playsInline className="mx-auto max-h-[56dvh] w-full rounded-lg bg-[#062B2A]" />
              : <p className="rounded-lg bg-[#F5F8F6] px-4 py-10 text-center text-sm text-[#546C68]">The video file is missing.</p>}
            <p className="text-[#0C2422]">{reel.caption}</p>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#546C68]"><Status value={reel.publicationStatus} />{plural(reel.likes || 0, 'like')}<span>Added {day(reel.createdAt)}</span></p>
          </div>
        </Dialog>
      )}
    </>
  );
}

const ENTRY_STATUS: Record<string, string> = { registered: 'Registered', pending: 'Not paid yet', paid: 'Paid', refunded: 'Refunded' };

/** Who registered for an event, and who has paid. */
function EventPeople({ event, onClose }: { event: any; onClose: () => void }) {
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    fetch('/api/admin/events/' + event.id, { cache: 'no-store' })
      .then(async (response) => { const body = await response.json(); if (!response.ok) throw new Error(body.error); if (active) setRows(body.registrations); })
      .catch((problem) => { if (active) setError(problem.message); });
    return () => { active = false; };
  }, [event.id]);
  const coming = (rows || []).filter((row) => ['registered', 'paid'].includes(row.status)).reduce((sum, row) => sum + row.people, 0);
  return (
    <Dialog wide title={event.title} onClose={onClose}>
      {error ? <p role="alert" className="text-[#B42318]">{error}</p> : !rows ? <p className="text-[#546C68]">Loading…</p> : !rows.length ? <p className="text-[#546C68]">Nobody has registered yet.</p> : (
        <>
          <p className="mb-3 text-[#546C68]">{coming} {coming === 1 ? 'person' : 'people'} coming</p>
          <ul className="divide-y divide-[#E6EEEB]">
            {rows.map((row) => (
              <li key={row.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <span>
                  <strong className="block text-[#0C2422]">{row.full_name}{row.people > 1 && ` + ${row.people - 1}`}</strong>
                  <span className="text-sm text-[#546C68]"><a className="hover:underline" href={'tel:' + row.phone}>{row.phone}</a>{row.email && ' · ' + row.email}</span>
                  {row.extra_payment_id && <span className="block text-sm text-[#B42318]">Paid twice. Refund {row.extra_payment_id} in Razorpay.</span>}
                </span>
                <span className="text-right text-sm font-semibold">{ENTRY_STATUS[row.status]}{row.amount_inr > 0 && <span className="block font-normal text-[#546C68]">₹{Number(row.amount_inr).toLocaleString('en-IN')}</span>}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Dialog>
  );
}

const BLANK_EVENT = { title: '', category: 'Community', venue: '', city: '', startDate: '', endDate: '', price: '', bannerUrl: '', description: '' };

function Events({ data, loading, admin, run }: SectionProps) {
  const [form, setForm] = useState<typeof BLANK_EVENT | null>(null);
  const [people, setPeople] = useState<any>(null);
  const [busy, setBusy] = useState('');
  const allowed = canPerformAdminAction(admin.role, 'create_event');
  const field = (key: keyof typeof BLANK_EVENT, label: string, type = 'text', required = true) => (
    <label className={key === 'title' ? 'sm:col-span-2' : ''}>
      <span className={LABEL}>{label}{!required && <span className="font-normal text-[#546C68]"> (optional)</span>}</span>
      <input type={type} required={required} maxLength={200} min={key === 'endDate' ? form!.startDate : undefined} value={form![key]} onChange={(event) => setForm({ ...form!, [key]: event.target.value })} className={INPUT} />
    </label>
  );
  const save = async (status: 'published' | 'draft') => {
    setBusy(status);
    const saved = await run('create_event', undefined, { ...form, startDate: new Date(form!.startDate).toISOString(), endDate: form!.endDate ? new Date(form!.endDate).toISOString() : null, status });
    setBusy('');
    if (saved) setForm(null);
  };
  return (
    <>
      {allowed && <div className="mb-4 flex justify-end"><Button tone="primary" onClick={() => setForm(BLANK_EVENT)}><Plus className="h-4 w-4" /> New event</Button></div>}
      <DataTable
        rows={data?.events || []}
        loading={loading}
        noun="event"
        empty="No events yet. Add the first one and it shows on the Events page."
        filters={[{ label: 'Live', value: 'published' }, { label: 'Draft', value: 'draft' }]}
        filterBy={(row) => row.status}
        search={(row) => [row.title, row.venue, row.city, row.category].join(' ')}
        columns={[
          { key: 'title', label: 'Event', sort: (row) => row.title, render: (row) => <Cell image={row.bannerUrl} title={row.title} detail={row.category} /> },
          { key: 'place', label: 'Where', render: (row) => joined(row.venue, row.city) },
          { key: 'when', label: 'Starts', sort: (row) => String(row.startDate), render: (row) => moment(row.startDate) },
          { key: 'fee', label: 'Entry', render: (row) => Number(row.price_inr) > 0 ? '₹' + Number(row.price_inr).toLocaleString('en-IN') : 'Free' },
          { key: 'status', label: 'Status', render: (row) => <Status value={row.status} /> },
          { key: 'actions', label: '', align: 'right', render: (row) => allowed && (
            <span className="inline-flex gap-2">
              <Button onClick={() => setPeople(row)}>People</Button>
              <Button busy={busy === row.id} onClick={async () => { setBusy(row.id); await run('toggle_event_status', row.id, { status: row.status === 'published' ? 'draft' : 'published' }); setBusy(''); }}>{row.status === 'published' ? 'Unpublish' : 'Publish'}</Button>
              <Button tone="danger" onClick={() => void run('delete_event', row.id, {}, { title: `Delete ${row.title}?`, description: 'The event is removed for good.', confirmLabel: 'Delete event', destructive: true })}>Delete</Button>
            </span>
          ) },
        ]}
      />
      {people && <EventPeople event={people} onClose={() => setPeople(null)} />}
      {form && (
        <Dialog wide title="New event" onClose={() => setForm(null)}>
          <form onSubmit={(event) => { event.preventDefault(); void save(((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === 'draft' ? 'draft' : 'published'); }} className="grid gap-4 sm:grid-cols-2">
            {field('title', 'Name of the event')}
            {field('venue', 'Venue')}
            {field('city', 'City')}
            {field('startDate', 'Starts', 'datetime-local')}
            {field('endDate', 'Ends', 'datetime-local', false)}
            {field('category', 'Category')}
            <label><span className={LABEL}>Entry fee for each person <span className="font-normal text-[#546C68]">(₹, leave empty if free)</span></span><input type="number" min={0} max={100000} step={1} inputMode="numeric" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} className={INPUT} /></label>
            <div><MediaUpload label="Picture" shape="photo" onUploaded={({ url }) => setForm((now) => now && { ...now, bannerUrl: url })} onCleared={() => setForm((now) => now && { ...now, bannerUrl: '' })} /></div>
            <label className="sm:col-span-2"><span className={LABEL}>About it</span><textarea required rows={4} maxLength={3000} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={INPUT} /></label>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button type="submit" value="draft" disabled={Boolean(busy)} busy={busy === 'draft'}>Save as draft</Button>
              <Button type="submit" value="published" tone="primary" disabled={Boolean(busy)} busy={busy === 'published'}>Publish event</Button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}

/* ---------- Questions and problems ---------- */

function Enquiries({ data, loading }: SectionProps) {
  const [open, setOpen] = useState<any>(null);
  return (
    <>
      <DataTable
        rows={data?.enquiries || []}
        loading={loading}
        noun="enquiry"
        empty="No enquiries yet. Questions customers send to shops and service partners show here."
        search={(row) => [row.customerName, row.customerPhone, row.businessName, row.requirement].join(' ')}
        columns={[
          { key: 'ask', label: 'Question', render: (row) => <span className="line-clamp-2 max-w-md text-left font-semibold text-[#0C2422]">{row.requirement}</span> },
          { key: 'customer', label: 'From', render: (row) => <Cell title={row.customerName} detail={row.customerPhone} /> },
          { key: 'business', label: 'To', render: (row) => row.businessName || 'Business removed' },
          { key: 'sent', label: 'Sent', sort: (row) => String(row.createdAt), render: (row) => moment(row.createdAt) },
          { key: 'status', label: 'Status', render: (row) => <Status value={row.status} /> },
          { key: 'open', label: '', align: 'right', render: (row) => <Button onClick={() => setOpen(row)}>Read</Button> },
        ]}
      />
      {open && (
        <Dialog title={`${open.customerName || 'A customer'} asked ${open.businessName || 'a business'}`} onClose={() => setOpen(null)}>
          <p className="mb-5 whitespace-pre-wrap leading-relaxed text-[#0C2422]">{open.requirement}</p>
          <Facts items={[['Phone', open.customerPhone], ['Sent', moment(open.createdAt)], ['Status', <Status key="s" value={open.status} />]]} />
        </Dialog>
      )}
    </>
  );
}

function Tickets({ data, loading, admin, run }: SectionProps) {
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const rows = data?.supportTickets || [];
  const ticket = rows.find((row: any) => row.id === open);
  const set = async (status: string) => {
    setBusy(status);
    if (await run('resolve_support_ticket', ticket.id, { status, adminResolutionNotes: note.trim() })) setOpen(null);
    setBusy('');
  };
  return (
    <>
      <DataTable
        rows={rows}
        loading={loading}
        noun="ticket"
        empty="No support tickets. When someone asks for help, it lands here."
        filters={[{ label: 'Open', value: 'open' }, { label: 'In review', value: 'in_review' }, { label: 'Resolved', value: 'resolved' }, { label: 'Closed', value: 'closed' }]}
        filterBy={(row) => row.status}
        search={(row) => [row.subject, row.description, row.customerName, row.customerEmail].join(' ')}
        columns={[
          { key: 'subject', label: 'Problem', render: (row) => <Cell title={row.subject} detail={<span className="line-clamp-1">{row.description}</span>} /> },
          { key: 'customer', label: 'From', render: (row) => <Cell title={row.customerName} detail={row.customerPhone || row.customerEmail} /> },
          { key: 'sent', label: 'Sent', sort: (row) => String(row.createdAt), render: (row) => moment(row.createdAt) },
          { key: 'status', label: 'Status', render: (row) => <Status value={row.status} /> },
          { key: 'open', label: '', align: 'right', render: (row) => <Button tone={row.status === 'open' ? 'primary' : 'quiet'} onClick={() => { setNote(row.adminResolutionNotes || ''); setOpen(row.id); }}>Open</Button> },
        ]}
      />
      {ticket && (
        <Dialog
          title={ticket.subject}
          onClose={() => setOpen(null)}
          footer={canPerformAdminAction(admin.role, 'resolve_support_ticket') && (
            <>
              {['resolved', 'closed'].includes(ticket.status)
                ? <Button busy={busy === 'open'} onClick={() => void set('open')}>Open it again</Button>
                : ticket.status === 'open' && <Button busy={busy === 'in_review'} onClick={() => void set('in_review')}>Mark in review</Button>}
              {ticket.status !== 'resolved' && <Button tone="primary" disabled={!note.trim()} busy={busy === 'resolved'} onClick={() => void set('resolved')}>Resolve</Button>}
            </>
          )}
        >
          <div className="space-y-5">
            <p className="whitespace-pre-wrap leading-relaxed">{ticket.description}</p>
            <Facts items={[['From', ticket.customerName], ['Phone', ticket.customerPhone], ['Email', ticket.customerEmail], ['Sent', moment(ticket.createdAt)]]} />
            <label className="block"><span className={LABEL}>How it was solved</span><textarea rows={3} maxLength={2000} value={note} onChange={(event) => setNote(event.target.value)} className={INPUT} /><span className="mt-1 block text-sm text-[#546C68]">Needed before you resolve it. It is saved with the ticket.</span></label>
          </div>
        </Dialog>
      )}
    </>
  );
}

const REPORTED: Record<string, string> = { shop: 'Shop', technician: 'Service partner', customer: 'Customer', product: 'Product', service: 'Service', video_reel: 'Reel', review: 'Review' };

function Reports({ data, loading, admin, run }: SectionProps) {
  const [open, setOpen] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const rows = data?.reports || [];
  const report = rows.find((row: any) => row.id === open);
  const set = async (status: string) => {
    setBusy(status);
    if (await run('resolve_report', report.id, { status, ...(note.trim() ? { solutionNote: note.trim() } : {}) })) setOpen(null);
    setBusy('');
  };
  return (
    <>
      <DataTable
        rows={rows}
        loading={loading}
        noun="report"
        empty="No reports. Anything people flag on Needora comes here."
        filters={[{ label: 'Waiting', value: 'pending' }, { label: 'Resolved', value: 'actioned' }, { label: 'Dismissed', value: 'dismissed' }]}
        filterBy={(row) => row.status}
        search={(row) => [row.item_name, row.reason, row.targetType].join(' ')}
        columns={[
          { key: 'item', label: 'Reported', render: (row) => <Cell title={row.item_name || REPORTED[row.targetType]} detail={REPORTED[row.targetType]} /> },
          { key: 'reason', label: 'Reason', render: (row) => <span className="line-clamp-2 max-w-md">{row.reason}</span> },
          { key: 'sent', label: 'Sent', sort: (row) => String(row.createdAt), render: (row) => moment(row.createdAt) },
          { key: 'status', label: 'Status', render: (row) => <Status value={row.status} /> },
          { key: 'open', label: '', align: 'right', render: (row) => <Button tone={row.status === 'pending' ? 'primary' : 'quiet'} onClick={() => { setNote(''); setOpen(row.id); }}>Open</Button> },
        ]}
      />
      {report && (
        <Dialog
          title={report.item_name || REPORTED[report.targetType] || 'Report'}
          onClose={() => setOpen(null)}
          footer={report.status === 'pending' && canPerformAdminAction(admin.role, 'resolve_report') && (
            <>
              <Button busy={busy === 'dismissed'} disabled={Boolean(busy)} onClick={() => void set('dismissed')}>Dismiss</Button>
              <Button tone="primary" busy={busy === 'actioned'} disabled={Boolean(busy)} onClick={() => void set('actioned')}>Mark resolved</Button>
            </>
          )}
        >
          <div className="space-y-5">
            <p className="whitespace-pre-wrap leading-relaxed">{report.reason}</p>
            <Facts items={[['What', REPORTED[report.targetType]], ['Sent', moment(report.createdAt)], ['Status', <Status key="s" value={report.status} />], ['Your note', report.solution_note || report.admin_note]]} />
            {report.status === 'pending' && (
              <>
                <p className="rounded-lg bg-[#F5F8F6] px-4 py-3 text-sm text-[#2C4643]">Resolving a report only closes it. To take something down, open it under Products, Reels, Reviews or Shops.</p>
                <label className="block"><span className={LABEL}>What you did <span className="font-normal text-[#546C68]">(optional)</span></span><textarea rows={3} maxLength={2000} value={note} onChange={(event) => setNote(event.target.value)} className={INPUT} /></label>
              </>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}

/* ---------- Bookings behind the scenes ---------- */

function Requests({ data, loading, admin, run }: SectionProps) {
  const allowed = canPerformAdminAction(admin.role, 'update_match');
  return (
    <DataTable
      rows={data?.matches || []}
      loading={loading}
      noun="request"
      empty="No service requests yet. Each booking sends one to the service partner."
      filters={[{ label: 'Waiting', value: 'pending' }, { label: 'Accepted', value: 'accepted' }, { label: 'Declined', value: 'declined' }, { label: 'Expired', value: 'expired' }]}
      filterBy={(row) => row.matchStatus}
      search={(row) => [row.customerName, row.providerName, row.serviceName, row.address].join(' ')}
      columns={[
        { key: 'service', label: 'Service', render: (row) => <Cell title={row.serviceName || 'Service visit'} detail={joined(row.date && day(row.date), row.timeSlot)} /> },
        { key: 'customer', label: 'Customer', render: (row) => <Cell title={row.customerName} detail={row.customerPhone} /> },
        { key: 'provider', label: 'Sent to', render: (row) => row.providerName || 'Partner removed' },
        { key: 'sent', label: 'Sent', sort: (row) => String(row.createdAt), render: (row) => moment(row.createdAt) },
        { key: 'status', label: 'Status', render: (row) => <Status value={row.matchStatus} /> },
        { key: 'actions', label: '', align: 'right', render: (row) => allowed && row.matchStatus === 'pending' && (
          <Button tone="danger" onClick={() => void run('update_match', row.id, { matchStatus: 'expired' }, { title: 'Close this request?', description: `${row.providerName || 'The partner'} can no longer accept it from their leads. The booking itself stays as it is.`, confirmLabel: 'Close request', destructive: true })}>Close</Button>
        ) },
      ]}
    />
  );
}

function Agreements({ data, loading, admin, run }: SectionProps) {
  const allowed = canPerformAdminAction(admin.role, 'update_agreement');
  const [open, setOpen] = useState<any>(null);
  return (
    <>
    <DataTable
      rows={data?.agreements || []}
      loading={loading}
      noun="agreement"
      empty="No agreements yet. A service partner writes one in their dashboard, under Agreements. The customer reads it and accepts. It shows here as soon as it is written."
      filters={[{ label: 'Proposed', value: 'proposed' }, { label: 'Accepted', value: 'accepted' }, { label: 'Not accepted', value: 'declined' }, { label: 'Completed', value: 'completed' }, { label: 'Cancelled', value: 'cancelled' }]}
      filterBy={(row) => row.agreementStatus}
      search={(row) => [row.customerName, row.providerName, row.serviceName].join(' ')}
      columns={[
        { key: 'service', label: 'Service', render: (row) => <Cell title={row.serviceName || 'Service visit'} detail={day(row.createdAt)} /> },
        { key: 'customer', label: 'Customer', render: (row) => row.customerName },
        { key: 'provider', label: 'Service partner', render: (row) => row.providerName || 'Partner removed' },
        { key: 'fee', label: 'Visit fee', align: 'right', sort: (row) => row.inspectionFee, render: (row) => money(row.inspectionFee) },
        { key: 'total', label: 'Estimate', align: 'right', sort: (row) => row.estimatedTotal || 0, render: (row) => row.estimatedTotal === null ? 'Not given' : money(row.estimatedTotal) },
        { key: 'status', label: 'Status', render: (row) => <Status value={row.agreementStatus} /> },
        { key: 'actions', label: '', align: 'right', render: (row) => <span className="inline-flex gap-2"><Button aria-label={`Read ${row.serviceName || 'agreement'}`} onClick={() => setOpen(row)}>Read</Button>{allowed && ['proposed', 'accepted'].includes(row.agreementStatus) && (
          <Button tone="danger" onClick={() => void run('update_agreement', row.id, { agreementStatus: 'cancelled' }, { title: 'Cancel this agreement?', description: `It ends for both ${row.customerName || 'the customer'} and ${row.providerName || 'the service partner'}.`, confirmLabel: 'Cancel agreement', destructive: true })}>Cancel</Button>
        )}</span> },
      ]}
    />
    {open && <Dialog title={open.serviceName || 'Agreement'} onClose={() => setOpen(null)}><AgreementText agreement={{ ...open, partner: open.providerName }} /></Dialog>}
    </>
  );
}

function WalkIns({ data, loading }: SectionProps) {
  return (
    <DataTable
      rows={data?.offlineSales || []}
      loading={loading}
      noun="sale"
      empty="No walk-in sales yet. Shops record them from their dashboard."
      search={(row) => [row.customerName, row.shopName, row.brandModel, row.invoiceNumber, row.productCategory].join(' ')}
      exportAs={{ name: 'needora-walk-in-sales', fields: { Customer: (row) => row.customerName, Shop: (row) => row.shopName, Product: (row) => row.brandModel, Category: (row) => row.productCategory, Invoice: (row) => row.invoiceNumber, Bought: (row) => row.purchaseDate, 'Warranty months': (row) => row.warrantyMonths } }}
      columns={[
        { key: 'product', label: 'Bought', render: (row) => <Cell title={row.brandModel} detail={row.productCategory} /> },
        { key: 'customer', label: 'Customer', sort: (row) => row.customerName, render: (row) => row.customerName },
        { key: 'shop', label: 'Shop', sort: (row) => row.shopName, render: (row) => row.shopName },
        { key: 'invoice', label: 'Invoice', render: (row) => row.invoiceNumber },
        { key: 'date', label: 'Date', sort: (row) => String(row.purchaseDate), render: (row) => day(row.purchaseDate) },
        { key: 'warranty', label: 'Warranty', render: (row) => row.warrantyMonths ? plural(row.warrantyMonths, 'month') : 'None' },
      ]}
    />
  );
}

/* ---------- Dora and system ---------- */

function Dora({ data, loading }: SectionProps) {
  const [open, setOpen] = useState<any>(null);
  return (
    <div className="space-y-6">
      <DataTable
        rows={data?.aiConversations || []}
        loading={loading}
        noun="conversation"
        empty="No one has chatted with Dora yet."
        search={(row) => [row.title, row.lastMessage].join(' ')}
        columns={[
          { key: 'title', label: 'Conversation', render: (row) => <Cell title={row.title || 'Conversation'} detail={<span className="line-clamp-1">{row.lastMessage}</span>} /> },
          { key: 'messages', label: 'Messages', align: 'right', sort: (row) => row.messageCount, render: (row) => row.messageCount },
          { key: 'when', label: 'Last used', sort: (row) => String(row.updatedAt), render: (row) => moment(row.updatedAt) },
          { key: 'open', label: '', align: 'right', render: (row) => <Button onClick={() => setOpen(row)}>Read</Button> },
        ]}
      />
      <h2 className="pt-2 text-lg font-bold text-[#0A3B39]">What people search for</h2>
      <DataTable
        rows={data?.searchQueries || []}
        loading={loading}
        noun="search"
        empty="No searches yet."
        search={(row) => [row.query, row.location].join(' ')}
        columns={[
          { key: 'query', label: 'Search', sort: (row) => row.query || '', render: (row) => <Cell title={row.query} /> },
          { key: 'place', label: 'Near', render: (row) => row.location || 'Not shared' },
          { key: 'results', label: 'Results', align: 'right', sort: (row) => row.results ?? -1, render: (row) => row.results ?? 'Not counted' },
          { key: 'when', label: 'When', sort: (row) => String(row.createdAt), render: (row) => moment(row.createdAt) },
        ]}
      />
      {open && (
        <Dialog wide title={open.title || 'Conversation'} onClose={() => setOpen(null)}>
          <p className="mb-4 text-sm text-[#546C68]">{open.userLabel}. Names are hidden to protect the customer.</p>
          {open.messages.length ? (
            <ol className="space-y-3">
              {open.messages.map((message: any) => (
                <li key={message.id} className={`max-w-[85%] rounded-xl px-4 py-3 text-sm ${message.sender === 'Dora AI' ? 'bg-[#E3F1EC]' : 'ml-auto bg-[#F5F8F6]'}`}>
                  <span className="mb-1 block font-semibold text-[#0A3B39]">{message.sender === 'Dora AI' ? 'Dora' : 'Customer'} <span className="font-normal text-[#546C68]">{moment(message.createdAt)}</span></span>
                  <span className="whitespace-pre-wrap leading-relaxed [overflow-wrap:anywhere]">{message.text}</span>
                </li>
              ))}
            </ol>
          ) : <p className="text-sm text-[#546C68]">This conversation has no messages.</p>}
        </Dialog>
      )}
    </div>
  );
}

function Notifications({ data, loading, admin, run, refresh }: SectionProps) {
  const [form, setForm] = useState({ title: '', message: '' });
  const [busy, setBusy] = useState(false);
  const rows = data?.notifications || [];
  const unread = rows.filter((row: any) => row.mine && !row.isRead).length;
  // Opening this page is reading your notifications.
  useEffect(() => {
    if (!unread) return;
    void fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      .then((response) => { if (response.ok) return refresh(); })
      .catch(() => undefined);
  }, [unread, refresh]);
  return (
    <div className="space-y-5">
      {canPerformAdminAction(admin.role, 'send_notification') && (
        <Panel title="Send a message to every customer">
          <form
            className="grid gap-4 px-5 pb-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] lg:items-end"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              const sent = await run('send_notification', undefined, form, { title: 'Send this to every active customer?', description: `“${form.title}” goes out right away and can’t be taken back.`, confirmLabel: 'Send to everyone' });
              setBusy(false);
              if (sent) setForm({ title: '', message: '' });
            }}
          >
            <label><span className={LABEL}>Title</span><input required maxLength={120} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className={INPUT} /></label>
            <label><span className={LABEL}>Message</span><input required maxLength={500} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} className={INPUT} /></label>
            <Button type="submit" tone="primary" busy={busy}><Send className="h-4 w-4" /> Send</Button>
          </form>
        </Panel>
      )}
      <DataTable
        rows={rows}
        loading={loading}
        noun="notification"
        empty="Nothing has been sent yet."
        filters={[{ label: 'To me', value: 'mine' }, { label: 'To others', value: 'others' }]}
        filterBy={(row) => (row.mine ? 'mine' : 'others')}
        startWith={rows.some((row: any) => row.mine) ? 'mine' : 'all'}
        key={loading ? 'loading' : 'ready'}
        search={(row) => [row.title, row.message, row.recipientName].join(' ')}
        columns={[
          { key: 'title', label: 'Message', render: (row) => <Cell title={row.mine && row.actionUrl ? <Link href={row.actionUrl} className="hover:underline">{row.title}</Link> : row.title} detail={row.message} /> },
          { key: 'to', label: 'To', render: (row) => row.mine ? 'You' : row.recipientName || 'Account removed' },
          { key: 'sent', label: 'Sent', sort: (row) => String(row.createdAt), render: (row) => moment(row.createdAt) },
          { key: 'read', label: 'Read', render: (row) => (row.isRead ? 'Yes' : 'Not yet') },
        ]}
      />
    </div>
  );
}

const CHANGED: Record<string, string> = {
  moderate_kyc: 'Reviewed an application', toggle_business_verify: 'Changed a partner’s approval', reject_partner_application: 'Rejected an application',
  moderate_job: 'Took down or put back a job', update_subcategories: 'Changed the subcategories', set_gold_badge: 'Changed a gold badge', remove_public_photo: 'Removed a public photo', update_gold_price: 'Changed the gold badge price',
  update_business_status: 'Changed a shop’s status', update_provider_status: 'Changed a service partner’s status', toggle_user_status: 'Changed a customer’s status',
  delete_user: 'Deleted a customer', update_product_status: 'Changed a product listing', moderate_reel: 'Reviewed a reel', create_event: 'Added an event',
  toggle_event_status: 'Changed an event', delete_event: 'Deleted an event', resolve_report: 'Closed a report', resolve_support_ticket: 'Updated a support ticket',
  update_match: 'Changed a service request', update_agreement: 'Changed an agreement', send_notification: 'Messaged every customer', update_admin_role: 'Changed an admin’s role',
  update_platform_settings: 'Changed a setting', create_category: 'Added a category', ADMIN_MFA_VERIFIED: 'Signed in', ADMIN_AUTHENTICATOR_RECOVERY: 'Used a recovery code',
};
const changed = (action: string) => {
  const parts = action.match(/^(create|update)_(\w+)$/);
  return CHANGED[action] || (parts ? `${parts[1] === 'create' ? 'Added' : 'Changed'} ${parts[2].replace(/_/g, ' ')}` : action.replace(/_/g, ' ').toLowerCase().replace(/^./, (letter) => letter.toUpperCase()));
};

function Activity({ data, loading }: SectionProps) {
  return (
    <DataTable
      rows={data?.auditLogs || []}
      loading={loading}
      noun="change"
      empty="Nothing yet. Every change made in this portal is recorded here."
      pageSize={20}
      search={(row) => [changed(row.action), row.actorName, row.entityName].join(' ')}
      exportAs={{ name: 'needora-activity', fields: { When: (row) => row.createdAt, Who: (row) => row.actorName, What: (row) => changed(row.action), Record: (row) => row.entityName || row.entityId } }}
      columns={[
        { key: 'what', label: 'What', render: (row) => <Cell title={changed(row.action)} detail={row.entityName} /> },
        { key: 'who', label: 'Who', sort: (row) => row.actorName, render: (row) => row.actorName || 'Admin removed' },
        { key: 'when', label: 'When', sort: (row) => String(row.createdAt), render: (row) => moment(row.createdAt) },
      ]}
    />
  );
}

function Team({ data, loading, admin, run }: SectionProps) {
  const allowed = canPerformAdminAction(admin.role, 'update_admin_role');
  const roles = Object.keys(ADMIN_ROLE_LABELS) as AdminRoleKey[];
  return (
    <div className="space-y-5">
      <DataTable
        rows={data?.adminUsers || []}
        loading={loading}
        noun="admin"
        empty="No admins found."
        search={(row) => [row.name, row.email].join(' ')}
        columns={[
          { key: 'name', label: 'Name', sort: (row) => row.name || '', render: (row) => <Cell title={row.id === admin.userId ? `${row.name} (you)` : row.name} detail={row.email} /> },
          { key: 'status', label: 'Status', render: (row) => <Status value={row.status} /> },
          { key: 'role', label: 'Role', render: (row) => allowed && row.id !== admin.userId ? (
            <select
              aria-label={`Role for ${row.name}`}
              value={row.role}
              className={`${INPUT} !w-auto`}
              onChange={(event) => void run('update_admin_role', row.id, { role: event.target.value }, { title: `Make ${row.name} a ${ADMIN_ROLE_LABELS[event.target.value as AdminRoleKey]}?`, description: ADMIN_ROLE_DESCRIPTIONS[event.target.value as AdminRoleKey], confirmLabel: 'Change role' })}
            >
              {roles.map((role) => <option key={role} value={role}>{ADMIN_ROLE_LABELS[role]}</option>)}
            </select>
          ) : ADMIN_ROLE_LABELS[row.role as AdminRoleKey] },
        ]}
      />
      <Panel title="What each role can do">
        <dl className="divide-y divide-[#E9F0ED] border-t border-[#E9F0ED] text-sm">
          {roles.map((role) => <div key={role} className="grid gap-1 px-5 py-3 sm:grid-cols-[200px_1fr] sm:gap-6"><dt className="font-semibold text-[#0C2422]">{ADMIN_ROLE_LABELS[role]}</dt><dd className="text-[#2C4643]">{ADMIN_ROLE_DESCRIPTIONS[role]}</dd></div>)}
        </dl>
      </Panel>
    </div>
  );
}

function ChangePassword() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ current: '', password: '', again: '' });
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; ok?: boolean } | null>(null);
  const close = () => { setOpen(false); setForm({ current: '', password: '', again: '' }); };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (form.password !== form.again) return setNote({ text: 'The two new passwords do not match.' });
    setBusy(true);
    setNote(null);
    const response = await fetch('/api/admin/password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ current: form.current, password: form.password }) }).catch(() => null);
    const body = await response?.json().catch(() => null);
    setBusy(false);
    if (!response?.ok) return setNote({ text: body?.error || 'Your password could not be changed. Please try again.' });
    close();
    setNote({ text: 'Your password is changed. Other devices are signed out.', ok: true });
  };
  return (
    <div className="mt-6">
      {!open && <Button onClick={() => { setNote(null); setOpen(true); }}>Change password</Button>}
      {open && (
        <form onSubmit={save} className="grid max-w-sm gap-4 border-t border-[#E9F0ED] pt-6">
          {([['current', 'Current password', 'current-password'], ['password', 'New password', 'new-password'], ['again', 'New password again', 'new-password']] as const).map(([key, label, autoComplete]) => (
            <label key={key} className="block">
              <span className={LABEL}>{label}</span>
              <input type="password" required maxLength={128} autoComplete={autoComplete} autoFocus={key === 'current'} className={INPUT} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
              {key === 'password' && <span className="mt-1.5 block text-sm text-[#546C68]">At least 8 characters with a capital letter, a small letter and a number.</span>}
            </label>
          ))}
          <div className="flex gap-2">
            <Button type="submit" tone="primary" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</Button>
            <Button onClick={() => { close(); setNote(null); }}>Cancel</Button>
          </div>
        </form>
      )}
      {note && <p role={note.ok ? 'status' : 'alert'} className={`mt-4 text-sm font-medium ${note.ok ? 'text-[#0B7268]' : 'text-[#B42318]'}`}>{note.text}</p>}
    </div>
  );
}

function Profile({ admin }: SectionProps) {
  return (
    <Panel className="max-w-2xl p-5 sm:p-6">
      <Facts items={[['Name', admin.name], ['Email', admin.email], ['Role', ADMIN_ROLE_LABELS[admin.role]], ['What you can do', ADMIN_ROLE_DESCRIPTIONS[admin.role]], ['Sign-in', 'Password and Google Authenticator']]} />
      <ChangePassword />
    </Panel>
  );
}

/* ---------- One place that knows which page shows what ---------- */

export default function AdminSection({ module, ...props }: SectionProps & { module: AdminModuleId }) {
  const { data, loading, admin, run } = props;
  const partners = { loading, run, role: admin.role };
  switch (module) {
    case 'retailer-applications':
      return <PartnerTable {...partners} queue rows={data?.retailerApplications || []} noun="shop" empty="No shop has applied yet. New applications appear here with their KYC document." />;
    case 'service-applications':
      return <PartnerTable {...partners} queue rows={data?.serviceApplications || []} noun="service partner" empty="No service partner has applied yet." />;
    case 'kyc':
      return <PartnerTable {...partners} queue rows={data?.kycQueue || []} noun="document" empty="No KYC documents yet." />;
    case 'retailers':
      return <PartnerTable {...partners} rows={data?.retailers?.length ? data.retailers : data?.shops || []} noun="shop" empty="No shops yet." />;
    case 'providers':
      return <PartnerTable {...partners} rows={data?.providers || []} noun="service partner" empty="No service partners yet." />;
    case 'orders': return <Orders {...props} />;
    case 'customers': return <Customers {...props} />;
    case 'locations': return <Places {...props} />;
    case 'products': return <Products {...props} />;
    case 'reels-all': return <Reels {...props} />;
    case 'events': return <Events {...props} />;
    case 'enquiries': return <Enquiries {...props} />;
    case 'support-tickets': return <Tickets {...props} />;
    case 'reports': return <Reports {...props} />;
    case 'matching': return <Requests {...props} />;
    case 'agreements': return <Agreements {...props} />;
    case 'offline-sales': return <WalkIns {...props} />;
    case 'ai-monitoring': return <Dora {...props} />;
    case 'notifications': return <Notifications {...props} />;
    case 'logs': return <Activity {...props} />;
    case 'roles': return <Team {...props} />;
    case 'profile': return <Profile {...props} />;
    default: return null;
  }
}
