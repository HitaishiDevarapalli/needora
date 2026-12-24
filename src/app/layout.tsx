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
import AutoLocationPrompt from '@/components/AutoLocationPrompt';

const jakarta = localFont({
  src: './jakarta-latin.woff2',
  weight: '400 800',
  variable: '--font-jakarta',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FFFFFF',
};

export const metadata: Metadata = {
  title: 'Needora — Discover the Good Nearby',
  description:
    'Discover verified local shops, explore curated everyday products, book trusted service professionals, watch local reels, and experience everything happening around you.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`scroll-smooth ${jakarta.variable}`}
      data-scroll-behavior="smooth"
    >
      <body className="min-h-screen bg-white font-sans antialiased selection:bg-royal selection:text-white">
        <LanguageProvider>
          <CmsProvider>
            <AuthLinkHandler />
            <AutoLocationPrompt />
            {children}
            <DoraAIWidget />
            <PrivacyAnalytics />
          </CmsProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
