import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import './premium.css';
import AuthLinkHandler from '@/components/auth/AuthLinkHandler';
import DoraAIWidget from '@/components/DoraAIWidget';
import './workspaces.css';
import './dora.css';
import './home.css';
import { CmsProvider } from '@/context/CmsContext';
import { LanguageProvider } from '@/context/LanguageContext';
import PrivacyAnalytics from '@/components/PrivacyAnalytics';
import CustomerTabs from '@/components/app/CustomerTabs';
import LocationPermissionPrompt from '@/components/LocationPermissionPrompt';

/* Anek is one family drawn for all three of Needora's languages. The Telugu and
   Devanagari files are only downloaded when a page contains those scripts. */
const anek = localFont({
  src: './fonts/anek-latin.woff2',
  weight: '100 800',
  variable: '--font-anek',
  display: 'swap',
  declarations: [{ prop: 'font-stretch', value: '75% 125%' }],
});

const anekTelugu = localFont({
  src: './fonts/anek-telugu.woff2',
  weight: '100 800',
  variable: '--font-anek-telugu',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0951-0952, U+0964-0965, U+0C00-0C7F, U+200C-200D, U+25CC' }],
});

const anekDevanagari = localFont({
  src: './fonts/anek-devanagari.woff2',
  weight: '100 800',
  variable: '--font-anek-devanagari',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+0900-097F, U+1CD0-1CF9, U+A8E0-A8FF' }],
});

/* Only the ₹ sign. Without this, every price made the phone fetch the whole Devanagari file. */
const anekRupee = localFont({
  src: './fonts/anek-rupee.woff2',
  weight: '100 800',
  variable: '--font-anek-rupee',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: 'unicode-range', value: 'U+20B9' }],
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FFFFFF',
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://needora-theta.vercel.app'),
  title: {
    default: 'Needora — Everything you need. Right around you.',
    template: '%s · Needora',
  },
  description:
    'Discover trusted local businesses, products and services near you. Search in English, Telugu or Hindi, or ask Dora, Needora’s discovery assistant.',
  applicationName: 'Needora',
  appleWebApp: { capable: true, title: 'Needora', statusBarStyle: 'default' },
  openGraph: {
    type: 'website',
    siteName: 'Needora',
    title: 'Needora — Everything you need. Right around you.',
    description:
      'AI-powered hyperlocal discovery connecting customers with verified local shops, products, and service professionals.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Needora — Everything you need. Right around you.',
    description: 'Everything you need, intelligently discovered around you.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`scroll-smooth ${anek.variable} ${anekTelugu.variable} ${anekDevanagari.variable} ${anekRupee.variable}`}
      data-scroll-behavior="smooth"
    >
      <body className="min-h-screen bg-white font-sans text-[#0C2422] antialiased selection:bg-[#0B7268] selection:text-white">
        <LanguageProvider>
          <CmsProvider>
            <AuthLinkHandler />
            <LocationPermissionPrompt />
            {children}
            <CustomerTabs />
            <DoraAIWidget />
            <PrivacyAnalytics />
          </CmsProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
