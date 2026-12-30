'use client';

import OwnerCatalog from '@/components/OwnerCatalog';
import OwnerAppointments from '@/components/OwnerAppointments';
import ProviderAvailability from '@/components/ProviderAvailability';
import OwnerProfile from '@/components/OwnerProfile';
import { StatusBadge } from '@/components/admin/AdminUiPrimitives';
import type { SectionProps } from './ShopSections';

/** The parts of the dashboard for a business that offers services. */
export default function ServiceSections({ tab, data, reload, showToast }: Omit<SectionProps, 'setTab'>) {
  const runAction = async (action: string, targetId: string | undefined, payload: Record<string, unknown>) => {
    const res = await fetch('/api/service-partner/dashboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, targetId, payload }),
    });
    const json = await res.json();
    showToast(json.message || json.error || 'Saved');
    if (res.ok) void reload();
  };

  return (
    <>
        {tab === 'profile' && <OwnerProfile kind="provider" part="details" />}

        {tab === 'agreements' && (
          <div className="overflow-x-auto rounded-2xl border border-[#DAE5E1] bg-white p-5 sm:p-6 space-y-3 text-[15px]">
            <h2 className="text-lg font-bold">Service Agreements</h2>
            {(data?.agreements || []).length === 0 ? (
              <div className="py-8 text-center text-[#546C68]">No service agreements yet.</div>
            ) : (
              <div className="divide-y divide-[#062B2A]/12">
                {data.agreements.map((a: any) => (
                  <div key={a.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-[#062B2A]">{a.serviceTitle} ({a.customerName})</div>
                      <div className="text-[#546C68]">{a.scopeSummary}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={a.agreementStatus} />
                      <button type="button" onClick={() => runAction('update_agreement_status', a.id, { agreementStatus: 'confirmed' })} className="nd-3d-gold-btn px-3 py-1 rounded-lg font-bold cursor-pointer">
                        Confirm Agreement
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}


        {tab === 'reviews' && (
          <div className="overflow-x-auto rounded-2xl border border-[#DAE5E1] bg-white p-5 sm:p-6 space-y-3 text-[15px]">
            <h2 className="text-lg font-bold">Customer Reviews</h2>
            {(data?.reviews || []).length === 0 ? (
              <div className="py-8 text-center text-[#546C68]">No customer reviews yet.</div>
            ) : (
              <div className="divide-y divide-[#062B2A]/12">
                {data.reviews.map((rv: any) => (
                  <div key={rv.id} className="py-3">
                    <div className="font-bold text-[#062B2A]">
                      {rv.customer?.name || 'Customer'} &bull; <span className="text-[#095A54]">{rv.rating}/5 ★</span>
                    </div>
                    <p className="text-[#546C68] mt-0.5">{rv.reviewText}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {tab === 'services' && <OwnerCatalog kind="service"/>}
        {tab === 'appointments' && <OwnerAppointments/>}
        {tab === 'availability' && <ProviderAvailability/>}
    </>
  );
}
