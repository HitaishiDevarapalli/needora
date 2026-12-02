'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import ExploreCategoriesShowcase from '@/components/ExploreCategoriesShowcase';
import VideoReelsSection from '@/components/VideoReelsSection';
import OneEventBanner from '@/components/OneEventBanner';
import NearbyDiscoverySection from '@/components/NearbyDiscoverySection';
import DoraSection from '@/components/DoraSection';
import PartnerSection from '@/components/PartnerSection';
import Footer from '@/components/Footer';
import BookingModal from '@/components/BookingModal';
import VoiceSearchModal from '@/components/VoiceSearchModal';
import AuthModal from '@/components/AuthModal';
import { ServiceItem } from '@/types';
import { ServiceExpertItem } from '@/data/futuristicCatalog';
import { POPULAR_SERVICES } from '@/data/mockData';
import { getStoredCity } from '@/lib/preferences';

export default function Home() {
  const router = useRouter();
  const [selectedService, setSelectedService] = useState<ServiceItem | null>(null);
  const [selectedExpertForEnquiry, setSelectedExpertForEnquiry] = useState<{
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

  const handleEnquireExpert = (expert: ServiceExpertItem) => {
    setSelectedExpertForEnquiry({
      id: expert.id,
      name: expert.name,
      category: expert.category,
      location: expert.location,
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {recentEnquirySuccess && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2">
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

      {/* 1. Navigation Bar */}
      <Header
        onOpenSearch={() => setVoiceSearchOpen(true)}
        onOpenAuth={handleOpenAuth}
      />

      {/* Main Content */}
      <main className="flex-1">
        {/* 2. Futuristic 3D Hero Section */}
        <Hero
          onSearchSubmit={handleSearchSubmit}
          onOpenVoiceSearch={() => setVoiceSearchOpen(true)}
        />

        {/* 3. Explore Categories (Shops, Products & Services) */}
        <ExploreCategoriesShowcase onEnquireExpert={handleEnquireExpert} />

        {/* 4. Local Reels with Filterable Tabs */}
        <VideoReelsSection />

        {/* 5. One Event – Get All Access (Interactive 3D Gift Box) */}
        <OneEventBanner />

        {/* 6. Nearby Discovery & Interactive Map */}
        <NearbyDiscoverySection />

        {/* 7. Dora AI – 3D Mascot Assistant */}
        <DoraSection onOpenVoiceSearch={() => setVoiceSearchOpen(true)} />

        {/* 8. Partner Section (Retailer & Service Provider) */}
        <PartnerSection />
      </main>

      {/* 9. Deep Navy Footer */}
      <Footer />

      {/* Modals */}
      <BookingModal
        isOpen={Boolean(selectedService || selectedExpertForEnquiry)}
        onClose={() => {
          setSelectedService(null);
          setSelectedExpertForEnquiry(null);
        }}
        service={selectedService}
        serviceName={selectedExpertForEnquiry?.name}
        providerName={selectedExpertForEnquiry?.name}
        businessName={selectedExpertForEnquiry?.name}
        businessId={selectedExpertForEnquiry?.id}
        category={selectedExpertForEnquiry?.category}
        onOrderPlaced={(enquiryData) =>
          setRecentEnquirySuccess(enquiryData?.id || 'ND-' + Math.floor(1000 + Math.random() * 9000))
        }
      />

      <VoiceSearchModal
        isOpen={voiceSearchOpen}
        onClose={() => setVoiceSearchOpen(false)}
        onSelectResult={(transcript) => handleSearchSubmit(transcript)}
      />

      <AuthModal
        isOpen={authModalOpen}
        mode={authMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(role) => {
          setAuthModalOpen(false);
          if (role === 'merchant') router.push('/merchant');
        }}
      />
    </div>
  );
}
