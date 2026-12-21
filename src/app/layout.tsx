import type { Metadata } from 'next';
import { Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import './premium.css';
import AuthLinkHandler from '@/components/auth/AuthLinkHandler';
import DoraAIWidget from '@/components/DoraAIWidget';
import NeedoraIntroSplash from '@/components/NeedoraIntroSplash';
import { CmsProvider } from '@/context/CmsContext';
import { LanguageProvider } from '@/context/LanguageContext';
import PrivacyAnalytics from '@/components/PrivacyAnalytics';

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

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
      className={`scroll-smooth ${playfair.variable} ${jakarta.variable}`}
      data-scroll-behavior="smooth"
    >
      <body className="min-h-screen bg-white text-[#584632] font-sans antialiased selection:bg-[#584632] selection:text-white">
        <LanguageProvider>
          <CmsProvider>
            <AuthLinkHandler />
            <NeedoraIntroSplash />
            {children}
            <DoraAIWidget />
            <PrivacyAnalytics />
          </CmsProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
