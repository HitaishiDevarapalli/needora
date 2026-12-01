'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import TrustBand from '@/components/TrustBand';
import CategoriesSection from '@/components/CategoriesSection';
import TopBusinessesSection from '@/components/TopBusinessesSection';
import HowItWorksSection from '@/components/HowItWorksSection';
import PopularServicesSection from '@/components/PopularServicesSection';
import WhyChooseSection from '@/components/WhyChooseSection';
import VideoReelsSection from '@/components/VideoReelsSection';
import TestimonialsSection from '@/components/TestimonialsSection';
import MerchantCtaBanner from '@/components/MerchantCtaBanner';
import Footer from '@/components/Footer';
import BookingModal from '@/components/BookingModal';
import VoiceSearchModal from '@/components/VoiceSearchModal';
import AuthModal from '@/components/AuthModal';
import { ServiceItem } from '@/types';
import { POPULAR_SERVICES } from '@/data/mockData';
import { getStoredCity } from '@/lib/preferences';

export default function Home() {
  const router = useRouter();
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [selectedMerchantForEnquiry, setSelectedMerchantForEnquiry] = useState<{
    id: string;
    name: string;
    category: string;
    location: string;
  } | null>(null);
  const [voiceSearchOpen, setVoiceSearchOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [recentEnquirySuccess, setRecentEnquirySuccess] = useState<string | null>(null);

  const handleOpenAuth = (mode: 'login' | 'signup') => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  const handleSearchSubmit = (query: string, city?: string) => {
    const trimmed = query.trim();
    const activeCity = city || getStoredCity();
    if (!trimmed) {
      router.push(`/search?city=${encodeURIComponent(activeCity)}`);
      return;
    }

    const matchedService = POPULAR_SERVICES.find(
      (s) =>
        s.title.toLowerCase().includes(trimmed.toLowerCase()) ||
        s.category.toLowerCase().includes(trimmed.toLowerCase())
    );
    if (matchedService) {
      setSelectedService(matchedService);
      return;
    }

    router.push(
      `/search?q=${encodeURIComponent(trimmed)}&city=${encodeURIComponent(activeCity)}`
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {recentEnquirySuccess && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-accent-600 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2">
          <span>
            ✓ Enquiry sent! Ref: {recentEnquirySuccess} (Direct WhatsApp &amp; SMS alert sent)
          </span>
          <button
            type="button"
            onClick={() => setRecentEnquirySuccess(null)}
            className="ml-2 font-bold text-white/80 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <Header
        onOpenSearch={() => setVoiceSearchOpen(true)}
        onOpenAuth={handleOpenAuth}
      />

      {/* Main Content */}
      <main className="flex-1">
        {/* 1. Hero (bg-white) */}
        <Hero
          onSearchSubmit={handleSearchSubmit}
          onOpenVoiceSearch={() => setVoiceSearchOpen(true)}
        />

        {/* 2. Trust Band under Hero (bg-brand-50) */}
        <TrustBand />

        {/* 3. Categories: 8 colorful tiles + More (bg-white) */}
        <CategoriesSection />

        {/* 4. Top Businesses Near You (bg-slate-50) */}
        <TopBusinessesSection
          onEnquire={(biz) =>
            setSelectedMerchantForEnquiry({
              id: biz.id,
              name: biz.name,
              category: biz.category,
              location: biz.location,
            })
          }
        />

        {/* 5. How It Works: 3 steps (bg-white) */}
        <HowItWorksSection />

        {/* 6. Popular Services (bg-slate-50) */}
        <PopularServicesSection
          onSelectService={(service) => setSelectedService(service)}
        />

        {/* 7. Why Choose Needora + App Links (bg-white) */}
        <WhyChooseSection />

        {/* 8. Merchant Reels (hidden automatically when there are no videos) */}
        <VideoReelsSection />

        {/* 9. Testimonials (bg-slate-50) */}
        <TestimonialsSection />

        {/* 10. Single Merchant CTA Banner: "Own a business? List free in 2 minutes." (bg-white) */}
        <MerchantCtaBanner />
      </main>

      {/* 11. Unified Footer */}
      <Footer />

      {/* Modals */}
      <BookingModal
        service={selectedService}
        businessId={selectedMerchantForEnquiry?.id}
        businessName={selectedMerchantForEnquiry?.name}
        category={selectedMerchantForEnquiry?.category}
        isOpen={Boolean(selectedService || selectedMerchantForEnquiry)}
        onClose={() => {
          setSelectedService(null);
          setSelectedMerchantForEnquiry(null);
        }}
        onOrderPlaced={(order) => {
          setRecentEnquirySuccess(order.orderNumber);
        }}
      />

      <VoiceSearchModal
        isOpen={voiceSearchOpen}
        onClose={() => setVoiceSearchOpen(false)}
        onSelectResult={(query: string) => {
          handleSearchSubmit(query);
        }}
      />

      <AuthModal
        isOpen={authModalOpen}
        mode={authMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(role) => {
          if (role === 'merchant') {
            window.location.href = '/merchant';
          }
        }}
      />
    </div>
  );
}
