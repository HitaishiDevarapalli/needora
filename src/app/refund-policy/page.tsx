import Header from '@/components/Header';
import Footer from '@/components/Footer';

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12">
        <div className="rounded-3xl border border-[#E8EAF0] bg-white p-8 space-y-5">
          <h1 className="font-display text-3xl font-extrabold text-[#101A43]">
            Refund &amp; Cancellation Policy
          </h1>
          <p className="text-sm text-[#70778A]">
            Last updated: December 2026 · Applicable across Needora Marketplace &amp; Services.
          </p>
          <section className="space-y-2 text-xs text-[#151B35] leading-relaxed">
            <h2 className="font-bold text-sm text-[#101A43]">1. Service Bookings Cancellation</h2>
            <p>
              Customers may reschedule or cancel verified service appointments anytime prior to technician dispatch (&quot;En Route&quot;) at zero cancellation penalty.
            </p>
            <h2 className="font-bold text-sm text-[#101A43] pt-2">2. Product Returns &amp; Store Exchanges</h2>
            <p>
              Items ordered online or reserved via local store pickup are eligible for return/exchange per each verified retailer&apos;s warranty &amp; return window (7 days standard for electronics/appliances with original invoice).
            </p>
            <h2 className="font-bold text-sm text-[#101A43] pt-2">3. Refund Processing</h2>
            <p>
              Online UPI/Card refunds initiated cleanly through Help &amp; Support resolve back to the original payment source within 5–7 business days. Direct store purchases follow on-site counter refund policies.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
