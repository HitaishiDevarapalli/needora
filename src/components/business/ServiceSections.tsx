'use client';

import ServiceAgreements from './ServiceAgreements';
import OwnerCatalog from '@/components/OwnerCatalog';
import OwnerAppointments from '@/components/OwnerAppointments';
import ProviderAvailability from '@/components/ProviderAvailability';
import OwnerProfile from '@/components/OwnerProfile';
import { StatusBadge } from '@/components/admin/AdminUiPrimitives';
import type { SectionProps } from './ShopSections';

/** The parts of the dashboard for a business that offers services. */
export default function ServiceSections({ tab, data, reload, joined = false }: Omit<SectionProps, 'setTab' | 'showToast'> & { /** The shop's page already asks for the name, phone and email. */ joined?: boolean }) {
  return (
    <>
        {tab === 'profile' && <OwnerProfile kind="provider" part={joined ? 'service' : 'details'} />}

        {tab === 'agreements' && <ServiceAgreements agreements={data?.agreements || []} bookings={data?.appointments || []} partner={data?.profile?.name || ''} reload={reload} />}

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
