import Link from 'next/link';
import { MapPin, ShieldCheck, UserCheck } from 'lucide-react';
import PolicyPage from '@/components/policy/PolicyPage';

export const metadata = { title: 'Privacy Policy — Needora' };

export default function PrivacyPage() {
  return (
    <PolicyPage
      path="/privacy" title="Privacy policy" updated="2 January 2027"
      intro="What Needora knows about you, why it needs it, and how you stay in control."
      short={[
        { icon: ShieldCheck, title: 'We don’t sell your details', text: 'Your enquiries are not resold to anyone.' },
        { icon: MapPin, title: 'Location only if you allow it', text: 'It is used to show the shops and services closest to you.' },
        { icon: UserCheck, title: 'You stay in control', text: 'Change your details or close your account whenever you want.' },
      ]}
      sections={[
        { id: 'what', title: 'What we keep', body: <ul><li>Your account: name, email or phone number, and the picture and addresses you add.</li><li>What you do on Needora: orders, bookings, enquiries, reviews, saved items and job applications.</li><li>For businesses: shop or service details, photos, and the papers sent for approval.</li></ul> },
        { id: 'google', title: 'Signing in with Google', body: <p>If you choose Continue with Google, we receive your name, email address and profile picture. We use them only to create your account and sign you in. We can’t see your Google password, and we don’t read your Gmail, contacts or files.</p> },
        { id: 'location', title: 'Your location', body: <p>Your browser or phone asks before sharing your location. We use it only to show nearby shops, products, events and services. You can say no and choose your area by hand.</p> },
        { id: 'sharing', title: 'Who sees your details', body: <><p>An enquiry, order, booking or job application is shared only with the business you chose, so they can answer you.</p><p>Some companies work for us: one stores our data, and Razorpay takes online payments. When you ask Dora a question or speak to Needora, your words are sent to an AI service to understand them. Your card number goes to Razorpay, not to us.</p></> },
        { id: 'cookies', title: 'Cookies', body: <p>We use cookies to keep you signed in and to remember your area. Visit counting starts only if you agree to it.</p> },
        { id: 'choices', title: 'Your choices', body: <p>You can change your details in <Link href="/profile">your account</Link>, or <Link href="/profile/delete-account">close your account</Link>. Orders and bookings that are still open must be finished or cancelled first. To ask what we keep about you, or to have it removed, write to us.</p> },
      ]}
    />
  );
}
