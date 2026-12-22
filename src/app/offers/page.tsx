import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
export const dynamic = 'force-dynamic';
export default async function OffersPage() {
  const result = await getSupabaseServiceClient()?.from('coupons_offers').select('id,code,title,discount_type,discount_value,min_order_inr,valid_until').eq('is_active',true).or('valid_until.is.null,valid_until.gt.' + new Date().toISOString()).order('created_at',{ascending:false}).limit(100);
  return <div className="min-h-screen bg-slate-50"><Header /><main className="mx-auto max-w-6xl px-4 py-10"><h1 className="mb-4 text-3xl font-bold">Current offers</h1><p className="mb-6">Use an eligible code at checkout. Minimum order and retailer restrictions apply.</p>
    {(!result||result.error)&&<p role="alert" className="text-blue-700">Unable to load current offers.</p>}{result?.data?.length===0&&<p>No active offers right now.</p>}
    <div className="grid gap-4 md:grid-cols-3">{result?.data?.map(offer=><article key={offer.id} className="rounded-2xl border bg-white p-6"><h2 className="font-bold">{offer.title}</h2><p className="my-3 text-lg">{offer.discount_type==='percentage'?offer.discount_value+'%':'₹'+offer.discount_value} off</p><p className="font-mono font-bold">{offer.code}</p><p className="mt-3 text-sm">Minimum order ₹{offer.min_order_inr}</p>{offer.valid_until&&<p className="text-sm">Valid until {new Date(offer.valid_until).toLocaleDateString('en-IN')}</p>}<Link href="/products" className="mt-4 inline-block underline">Browse products</Link></article>)}</div>
  </main><Footer /></div>;
}
