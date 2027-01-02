'use client';

import { placeOnMap } from '@/lib/maps/link';

import GoogleMapsView from '@/components/maps/GoogleMapsView';
import GoldBadge from '@/components/GoldBadge';
import { useState } from 'react';
import { FileText } from 'lucide-react';
import { Button, Cell, DataTable, Dialog, Facts, INPUT, Status, day, joined, plural, type RunAction } from '@/components/admin/kit';
import { canPerformAdminAction, type AdminRoleKey } from '@/lib/admin/rbac';

export const REVIEW_FILTERS = [
  { label: 'Waiting', value: 'pending' },
  { label: 'Approved', value: 'verified' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'Needs new document', value: 'requires_reupload' },
  { label: 'Suspended', value: 'suspended' },
];
const nameOf = (row: any) => row.businessName || row.providerName;

/** One partner: who they are, their document, and what you can decide about them. */
export function PartnerDialog({ row, role, run, onClose }: { row: any; role: AdminRoleKey; run: RunAction; onClose: () => void }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const service = Boolean(row.providerName) || row.partnerType === 'Service partner';
  const name = nameOf(row);
  const status: string = row.reviewStatus || 'pending';
  const isImage = /\.(jpe?g|png|webp)$/i.test(decodeURIComponent(row.fileUrl || ''));
  const pinned = Boolean(Number(row.latitude) && Number(row.longitude));
  const canReview = canPerformAdminAction(role, 'moderate_kyc');
  const statusAction = service ? 'update_provider_status' : 'update_business_status';
  const canSuspend = canPerformAdminAction(role, statusAction);

  const act = async (key: string, ...args: Parameters<RunAction>) => {
    setBusy(key);
    const saved = await run(...args);
    setBusy('');
    // If it was cancelled or refused, the note stays where it was.
    if (saved) onClose();
  };
  const decide = (approved: boolean) =>
    act(
      approved ? 'approve' : 'reject',
      'moderate_kyc',
      row.id,
      { reviewStatus: approved ? 'verified' : 'rejected', reviewNotes: note.trim() },
      approved
        ? { title: `Approve ${name}?`, description: `${name} goes live on Needora, and their dashboard opens.`, confirmLabel: 'Approve' }
        : { title: `Send ${name} back?`, description: 'They will see your note, and can correct the application and send it again.', confirmLabel: 'Send back', destructive: true }
    );
  const setActive = (active: boolean) =>
    act('status', statusAction, row.id, service ? { serviceStatus: active ? 'active' : 'suspended' } : { status: active ? 'active' : 'suspended' }, {
      title: active ? `Bring back ${name}?` : `Suspend ${name}?`,
      description: active ? 'They show on Needora again.' : 'They disappear from Needora and can’t take orders or bookings until you bring them back.',
      confirmLabel: active ? 'Bring back' : 'Suspend',
      destructive: !active,
    });

  const removePhoto = (which: 'photo' | 'cover') =>
    act('photo', 'remove_public_photo', row.id, { which }, {
      title: `Remove this ${which} from ${name}?`, description: 'Customers stop seeing it at once. The business can add another one from its dashboard.', confirmLabel: 'Remove', destructive: true,
    });

  const setBadge = (level: string) =>
    act('gold', 'set_gold_badge', row.id, { level: level || null }, {
      title: level ? `Give ${name} the ${level} badge?` : `Remove the badge from ${name}?`,
      description: level ? `Customers see a ${level} badge next to their name.` : 'The badge disappears from their page and listings. A gold badge they paid for stays.',
      confirmLabel: level ? `Give ${level} badge` : 'Remove badge',
      destructive: !level,
    });

  return (
    <Dialog
      wide
      title={name}
      onClose={onClose}
      footer={
        <>
          {canSuspend && status === 'verified' && <Button tone="danger" className="mr-auto" busy={busy === 'status'} onClick={() => void setActive(false)}>Suspend</Button>}
          {canSuspend && status === 'suspended' && <Button tone="primary" busy={busy === 'status'} onClick={() => void setActive(true)}>Bring back</Button>}
          {status === 'verified' && canPerformAdminAction(role, 'set_gold_badge') && (
            <select aria-label="Badge" value={row.badgeGiven || ''} disabled={Boolean(busy)} onChange={(event) => void setBadge(event.target.value)} className="min-h-10 rounded-lg border border-[#BFD0CB] bg-white px-3 text-sm font-semibold text-[#0A3B39]">
              <option value="">No badge</option><option value="silver">Silver badge</option><option value="gold">Gold badge</option><option value="diamond">Diamond badge</option>
            </select>
          )}
          {canReview && status !== 'suspended' && (
            <Button tone="danger" disabled={!note.trim() || Boolean(busy)} busy={busy === 'reject'} onClick={() => void decide(false)}>
              {status === 'verified' ? 'Take back approval' : 'Reject'}
            </Button>
          )}
          {canReview && !['verified', 'suspended'].includes(status) && (
            <Button tone="primary" disabled={!row.fileUrl || Boolean(busy)} busy={busy === 'approve'} onClick={() => void decide(true)}>Approve</Button>
          )}
        </>
      }
    >
      <div className="space-y-6">
        <div className="flex items-center gap-3"><Status value={status} />{row.goldBadge && <GoldBadge level={row.goldBadge} />}{row.goldBadge === 'gold' && row.badgeGiven !== 'gold' && <span className="text-sm text-[#546C68]">Paid for by the business</span>}</div>
        {row.reviewNotes && status !== 'verified' && <p className="rounded-lg bg-[#FFF6E0] px-4 py-3 text-sm text-[#5C3D00]"><strong>Last note to them:</strong> {row.reviewNotes}</p>}
        <Facts
          items={[
            ['Owner', row.ownerName || row.contactPerson],
            ['Phone', (row.ownerPhone || row.phone) && <a className="text-[#0B7268] underline underline-offset-4" href={`tel:${row.ownerPhone || row.phone}`}>{row.ownerPhone || row.phone}</a>],
            ['Email', row.ownerEmail || row.email],
            ['Category', row.category],
            ['Address', joined(row.address, row.city, row.pincode)],
            ['GSTIN', row.gstin],
            ['Skills', row.skills?.join(', ')],
            ['Applied', day(row.createdAt)],
          ]}
        />
        <div>
          <h3 className="font-bold text-[#0A3B39]">Is the location correct?</h3>
          <p className="mb-2 text-sm text-[#546C68]">{pinned ? 'The pin is where they say the business is. Open both links. They should show the same place. If they don’t, call them and ask.' : 'They have not placed a pin. Directions will use the written address.'}</p>
          {pinned && <GoogleMapsView mode="directory" heightClass="h-56" markers={[{ id: row.id, name, address: row.address, city: row.city, latitude: Number(row.latitude), longitude: Number(row.longitude) }]} />}
          <p className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-[#0B7268]">
            {pinned && <a className="underline underline-offset-4" target="_blank" rel="noopener noreferrer" href={placeOnMap(row.latitude, row.longitude, name)}>Open their pin</a>}
            <a className="underline underline-offset-4" target="_blank" rel="noopener noreferrer" href={placeOnMap(null, null, joined(name, row.address, row.city, row.pincode))}>Search the written address</a>
          </p>
        </div>
        <div>
          <h3 className="font-bold text-[#0A3B39]">Public photos</h3>
          <p className="mb-2 text-sm text-[#546C68]">Everyone sees these. If one shows an Aadhaar, PAN or other ID, remove it before you approve.</p>
          {row.publicPhoto || row.publicCover ? (
            <div className="flex flex-wrap gap-4">
              {([['photo', row.publicPhoto], ['cover', row.publicCover]] as const).filter(([, src]) => src).map(([which, src]) => (
                <div key={which} className="w-56">
                  <img src={src} alt={`Public ${which} of ${name}`} className="h-40 w-full rounded-lg border border-[#DAE5E1] bg-[#F5F8F6] object-contain" />
                  {canReview && <Button tone="danger" className="mt-2" disabled={Boolean(busy)} busy={busy === 'photo'} onClick={() => void removePhoto(which)}>Remove {which}</Button>}
                </div>
              ))}
            </div>
          ) : <p className="text-sm text-[#2C4643]">None added.</p>}
        </div>
        <div>
          <h3 className="mb-2 font-bold text-[#0A3B39]">KYC document (private)</h3>
          {row.fileUrl ? (
            <div className="space-y-3">
              {isImage && <img src={row.fileUrl} alt={`KYC document from ${name}`} className="max-h-[420px] w-full rounded-lg border border-[#DAE5E1] bg-[#F5F8F6] object-contain" />}
              <a href={row.fileUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#BFD0CB] px-4 text-sm font-semibold text-[#0A3B39] hover:border-[#0B7268] hover:bg-[#F5F8F6]">
                <FileText className="h-4 w-4" /> Open {row.documentType || 'the document'}
              </a>
            </div>
          ) : (
            <p className="rounded-lg bg-[#FFF6E0] px-4 py-3 text-sm text-[#5C3D00]">They haven’t added a document, so they can’t be approved yet. Send the application back with a note asking for one.</p>
          )}
        </div>
        {canReview && status !== 'suspended' && (
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-[#0C2422]">Note to the partner</span>
            <textarea rows={3} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="The licence photo is blurred. Please upload a clearer one." className={INPUT} />
            <span className="mt-1 block text-sm text-[#546C68]">Needed when you {status === 'verified' ? 'take back approval' : 'reject'}, so they know what to fix.</span>
          </label>
        )}
      </div>
    </Dialog>
  );
}

/** Applications and partners. `queue` puts waiting ones first and opens on them. */
export default function PartnerTable({ rows, loading, role, run, noun, empty, queue = false }: {
  rows: any[]; loading: boolean; role: AdminRoleKey; run: RunAction; noun: string; empty: string; queue?: boolean;
}) {
  const [open, setOpen] = useState<any>(null);
  const waiting = rows.some((row) => row.reviewStatus === 'pending');
  const list = queue ? [...rows].sort((a, b) => Number(b.reviewStatus === 'pending') - Number(a.reviewStatus === 'pending')) : rows;
  return (
    <>
      <DataTable
        key={loading ? 'loading' : 'ready'}
        rows={list}
        loading={loading}
        noun={noun}
        empty={empty}
        filters={REVIEW_FILTERS.filter((filter) => filter.value === 'pending' || rows.some((row) => row.reviewStatus === filter.value))}
        filterBy={(row) => row.reviewStatus || 'pending'}
        startWith={queue && waiting ? 'pending' : 'all'}
        search={(row) => [nameOf(row), row.ownerName, row.contactPerson, row.ownerPhone, row.phone, row.ownerEmail, row.email, row.city, row.gstin, row.category].join(' ')}
        exportAs={{
          name: `needora-${noun.replace(/\W+/g, '-')}s`,
          fields: { Name: nameOf, Owner: (row) => row.ownerName || row.contactPerson, Phone: (row) => row.ownerPhone || row.phone, Email: (row) => row.ownerEmail || row.email, Category: (row) => row.category, Address: (row) => joined(row.address, row.city, row.pincode), GSTIN: (row) => row.gstin, Status: (row) => row.reviewStatus, Applied: (row) => day(row.createdAt) },
        }}
        columns={[
          { key: 'name', label: 'Name', sort: nameOf, render: (row) => <Cell title={row.goldBadge ? <span className="inline-flex flex-wrap items-center gap-2">{nameOf(row)} <GoldBadge level={row.goldBadge} /></span> : nameOf(row)} detail={joined(row.ownerName || row.contactPerson, row.ownerPhone || row.phone)} /> },
          { key: 'category', label: 'Category', render: (row) => row.partnerType ? joined(row.partnerType, row.category) : row.category },
          { key: 'city', label: 'City', sort: (row) => row.city || '', render: (row) => row.city },
          ...(queue ? [] : [{ key: 'size', label: 'Listed', render: (row: any) => row.productsCount === undefined ? plural(row.bookingsCount || 0, 'booking') : plural(row.productsCount, 'product') }]),
          { key: 'applied', label: queue ? 'Applied' : 'Joined', sort: (row) => String(row.createdAt), render: (row) => day(row.createdAt) },
          { key: 'status', label: 'Status', render: (row) => <span className="inline-flex flex-col items-end gap-0.5 md:items-start"><Status value={row.reviewStatus} />{!row.fileUrl && <span className="text-sm text-[#9A5B00]">No document</span>}</span> },
          { key: 'open', label: '', align: 'right', render: (row) => <Button tone={row.reviewStatus === 'pending' ? 'primary' : 'quiet'} aria-label={`${row.reviewStatus === 'pending' ? 'Review' : 'Open'} ${nameOf(row)}`} onClick={() => setOpen(row)}>{row.reviewStatus === 'pending' ? 'Review' : 'Open'}</Button> },
        ]}
      />
      {open && <PartnerDialog row={rows.find((row) => row.id === open.id) || open} role={role} run={run} onClose={() => setOpen(null)} />}
    </>
  );
}
