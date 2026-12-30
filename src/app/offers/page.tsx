import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHead from '@/components/ui/PageHead';
import OffersNow from '@/components/marketplace/OffersNow';
import { getSupabaseServiceClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function OffersPage() {
  const result = await getSupabaseServiceClient()
    ?.from('coupons_offers')
    .select('id,code,title,discount_type,discount_value,min_order_inr,valid_until')
    .eq('is_active', true)
    .or('valid_until.is.null,valid_until.gt.' + new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(100);
  const codes = result?.data || [];
  return (
    <div className="premium-site flex min-h-screen flex-col bg-white text-[#0C2422]">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <PageHead title="Current offers" text="Lower prices from local shops and service partners." />
        {codes.length > 0 && (
          <section className="mb-12">
            <h2 className="mb-1 text-xl font-bold">Codes for checkout</h2>
            <p className="mb-4 text-[#546C68]">Type the code when you place an order.</p>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {codes.map((offer) => (
                <li key={offer.id} className="rounded-2xl border border-[#DAE5E1] p-5">
                  <h3 className="font-bold">{offer.title}</h3>
                  <p className="mt-1 text-lg font-bold text-[#0B7268]">{offer.discount_type === 'percentage' ? `${offer.discount_value}%` : `₹${offer.discount_value}`} off</p>
                  <p className="mt-3 w-fit rounded-lg border border-dashed border-[#0B7268] bg-[#F5F8F6] px-3 py-1.5 font-mono font-bold">{offer.code}</p>
                  <p className="mt-3 text-sm text-[#546C68]">
                    {Number(offer.min_order_inr) > 0 ? `On orders of ₹${offer.min_order_inr} or more.` : 'On any order.'}
                    {offer.valid_until && ` Ends ${new Date(offer.valid_until).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}.`}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
        <OffersNow />
      </main>
      <Footer />
    </div>
  );
}
