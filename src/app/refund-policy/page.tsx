import Link from 'next/link';
import { CalendarX2, PackageX, Wallet } from 'lucide-react';
import PolicyPage from '@/components/policy/PolicyPage';

export const metadata = { title: 'Refunds & Cancellation — Needora' };

export default function RefundPolicyPage() {
  return (
    <PolicyPage
      path="/refund-policy" title="Refunds and cancellation" updated="2 January 2027"
      intro="How to cancel an order or a booking, and how your money comes back."
      short={[
        { icon: PackageX, title: 'Orders', text: 'Cancel from your account until the shop packs the order.' },
        { icon: CalendarX2, title: 'Bookings', text: 'Cancel or move a visit free of charge before the person sets out.' },
        { icon: Wallet, title: 'Money back', text: 'Online refunds take 5 to 7 business days.' },
      ]}
      sections={[
        { id: 'orders', title: 'Cancelling an order', body: <p>Open <Link href="/orders">your orders</Link> and choose cancel. You can do this while the order is placed or confirmed. After the shop has packed it, please speak to the shop.</p> },
        { id: 'bookings', title: 'Cancelling a service booking', body: <p>You can cancel or change the time of a visit at no cost, any time before the service person is on the way.</p> },
        { id: 'returns', title: 'Returns and exchanges', body: <p>Each shop has its own return and warranty rules for what you order online or collect from the store. For electronics and appliances the standard time is 7 days, with the original bill.</p> },
        { id: 'refunds', title: 'Getting your money back', body: <ul><li>Ask for a refund through <Link href="/help">Help</Link>.</li><li>UPI and card refunds go back to the account you paid from, within 5 to 7 business days.</li><li>If you paid at the shop, the shop’s own refund rules apply.</li></ul> },
      ]}
    />
  );
}
