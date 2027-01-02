import Link from 'next/link';
import { Handshake, IndianRupee, Store } from 'lucide-react';
import PolicyPage from '@/components/policy/PolicyPage';

export const metadata = { title: 'Terms & Conditions — Needora' };

export default function TermsPage() {
  return (
    <PolicyPage
      path="/terms" title="Terms and conditions" updated="2 January 2027"
      intro="The simple rules for using Needora, for customers and for businesses."
      short={[
        { icon: Handshake, title: 'You deal directly', text: 'Needora connects you. The price and the work are agreed with the business.' },
        { icon: Store, title: 'Businesses must be honest', text: 'Correct details, clear prices and timely answers.' },
        { icon: IndianRupee, title: 'No middleman price', text: 'Needora adds no markup to a business’s price.' },
      ]}
      sections={[
        { id: 'needora', title: 'What Needora does', body: <p>Needora helps you find shops, products, local events and service providers near you. The sale or the work is between you and the business. Prices, delivery and other terms are confirmed directly with them.</p> },
        { id: 'account', title: 'Your account', body: <ul><li>Give correct details, and keep your password to yourself.</li><li>Don’t use another person’s name, phone number or email.</li><li>Tell us if someone else uses your account.</li></ul> },
        { id: 'business', title: 'For shops and service partners', body: <ul><li>Keep your details, photos, prices and stock correct.</li><li>Answer customers in good time.</li><li>List only what you are allowed to sell or do.</li><li>Needora checks a business before it is shown, and can remove one that breaks these rules.</li></ul> },
        { id: 'agreements', title: 'Service agreements', body: <p>A service partner can send you a written agreement with the work, price and dates. Read it before you accept. It is between you and the partner, and it can’t be changed after you accept it.</p> },
        { id: 'content', title: 'Photos, reels and reviews', body: <p>Post only what is yours and true. Don’t post anything that is fake, harmful or against the law. We can take such posts down.</p> },
        { id: 'payments', title: 'Payments', body: <p>Online payments are taken by Razorpay. The gold badge is paid for one month at a time and is not charged again by itself. For money back, see the <Link href="/refund-policy">refund policy</Link>.</p> },
      ]}
    />
  );
}
