'use client';

import { cleanSlug } from '@/lib/urls';
import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';


import { useSupabaseRealtimeSync } from '@/hooks/useSupabaseRealtimeSync';
import { MANDATORY_INSPECTION_DISCLOSURE } from '@/lib/trValidation';
import {
  Star,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Clock,
  CheckCircle2,
  MapPin,
  Phone,
  MessageCircle,
  CalendarCheck,
  AlertTriangle,
} from 'lucide-react';

export default function ServicesDirectoryClient() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get('cat') || 'all';
  const [selectedSlug, setSelectedSlug] = useState(initialCat);
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [liveProviders, setLiveProviders] = useState<any[]>([]);
  const [liveServices, setLiveServices] = useState<any[]>([]);
  const [liveCategories, setLiveCategories] = useState<any[]>([]);
  const [bookingNotice, setBookingNotice] = useState<string | null>(null);

  const loadServices = useCallback(() => {
    fetch('/api/sync/discovery', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        setDbConnected(Boolean(json.dbConnected));
        if (json.dbConnected) {
          setLiveProviders(Array.isArray(json.providers) ? json.providers : []);
          setLiveServices(Array.isArray(json.services) ? json.services : []);
          const srvCats = (Array.isArray(json.categories) ? json.categories : []).filter(
            (c: any) => c.category_type === 'service'
          );
          if (srvCats.length > 0) setLiveCategories(srvCats);
        }
      })
      .catch(() => setDbConnected(false));
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  useSupabaseRealtimeSync({
    channelName: 'needora-customer-services',
    tables: ['service_provider_profiles', 'services', 'categories'],
    onSync: loadServices,
  });

  const categoryTabs =
    dbConnected && liveCategories.length > 0
      ? liveCategories.map((c: any) => ({ id: c.id, slug: c.slug, name: c.name }))
      : [];

  const expertsPool = dbConnected
    ? liveProviders.map((p: any) => {
        const providerServices = liveServices.filter((s: any) => s.provider_id === p.id);
        const minPrice =
          providerServices.length > 0
            ? Math.min(...providerServices.map((s: any) => Number(s.price_inr || 199)))
            : null;
        return {
          id: p.id,
          name: p.provider_name,
          role: p.primary_category || 'Home Service Specialist',
          rating: 'No reviews yet',
          jobsCompleted: 'Verified',
          skills: Array.isArray(p.skills) && p.skills.length > 0 ? p.skills : [p.primary_category || 'Inspection'],
          availability: p.is_online ? 'Online Now' : 'Scheduled Visits',
          startingPrice: minPrice === null ? 'Rate card pending' : `₹${minPrice} visit`,
          location: `${p.workshop_address || ''}, ${p.city || 'Nidamanuru'}`,
          avatar:
            'https://images.unsplash.com/photo-1581578731548-c64645cc6952?w=300&auto=format&fit=crop&q=80',
          phone: p.contact_phone || '',
          whatsapp: (p.contact_phone || '').replace(/\D/g, ''),
          firstServiceId: providerServices[0]?.id || null,
        };
      })
    : [];

  const activeCategoryName =
    categoryTabs.find((c) => c.slug === selectedSlug)?.name.toLowerCase() || '';

  const filteredExperts = expertsPool.filter((e) => {
    if (selectedSlug === 'all') return true;
    return (
      e.role.toLowerCase().includes(activeCategoryName.split(' ')[0]) ||
      e.skills.some((s: string) => s.toLowerCase().includes(activeCategoryName.split(' ')[0]))
    );
  });

  const handleBookVisit = (expert: any) => {
    if (!expert.firstServiceId) { setBookingNotice('This provider has no published service rate card yet.'); return; }
    window.location.assign('/services/' + expert.firstServiceId);
  };

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {bookingNotice && (
        <div className="mb-6 rounded-xl bg-navy-900 px-4 py-3 text-xs font-semibold text-white">
          {bookingNotice}
        </div>
      )}

      {dbConnected === false && (
        <div role="status" className="mb-5 rounded-xl border border-[#DAE5E1] bg-[#E3F1EC]/70 px-4 py-3 text-sm font-medium text-[#2C4643]">
          Live service database is not configured in this environment. Connect Supabase credentials to browse active specialists.
        </div>
      )}
      {/* Breadcrumb & Title */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 shadow-xs hover:border-blue-400 transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
          <nav className="text-xs text-slate-500 flex items-center gap-2">
            <Link href="/" className="hover:text-blue-600 transition-colors">Home</Link>
            <span>/</span>
            <span className="text-slate-800 font-semibold">Services</span>
          </nav>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0C2422] tracking-tight">
          Explore All Local Services
        </h1>
        <p className="text-sm sm:text-base text-[#546C68] mt-2 max-w-2xl">
          Verified service specialists across Nidamanuru, Vijayawada &amp; Ramavarapadu. Direct doorstep payment after inspection.
        </p>
      </div>

      {/* Mandatory Disclosure Notice */}
      <div className="mb-6 flex items-center gap-2 rounded-xl border border-[#DAE5E1] bg-[#E3F1EC] px-4 py-3 text-xs font-semibold text-[#0C2422]">
        <AlertTriangle className="h-4 w-4 shrink-0 text-[#0B7268]" />
        <span>{MANDATORY_INSPECTION_DISCLOSURE}</span>
      </div>

      {/* Admin-Synchronized Service Categories */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 no-scrollbar">
        <span className="text-xs font-bold text-navy-900 shrink-0">Categories:</span>
        <button
          type="button"
          onClick={() => setSelectedSlug('all')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 cursor-pointer ${
            selectedSlug === 'all'
              ? 'bg-[#0B7268] text-white'
              : 'bg-white border border-[#DAE5E1] text-[#0C2422]'
          }`}
        >
          All Services
        </button>
        {categoryTabs.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedSlug(cat.slug)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
              selectedSlug === cat.slug
                ? 'bg-[#0B7268] text-white'
                : 'bg-white border border-[#DAE5E1] text-[#0C2422] hover:border-[#0B7268] hover:text-[#095A54]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Verified Service Experts */}
      <h2 className="font-display text-xl sm:text-2xl font-bold text-navy-900 mb-5">
        Top Verified Service Experts Nearby
      </h2>
      {filteredExperts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 mb-14">
          No active service providers match this category right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-14">
          {filteredExperts.map((expert) => (
            <div
              key={expert.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-card flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start gap-3">
                  <img
                    src={expert.avatar}
                    alt={expert.name}
                    className="w-12 h-12 rounded-2xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <h3 className="text-sm font-bold text-navy-900 truncate">{expert.name}</h3>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#1FB592] shrink-0" />
                    </div>
                    <p className="text-[11px] font-medium text-brand-600 truncate">{expert.role}</p>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                      <Star className="w-3 h-3 fill-blue-400 text-blue-400" />
                      <span className="font-bold text-navy-900">{expert.rating}</span>
                      <span>({expert.jobsCompleted})</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {expert.skills.slice(0, 3).map((s: string) => (
                    <span key={s} className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-medium text-navy-800">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1 text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full font-semibold">
                    <Clock className="w-3 h-3" /> {expert.availability}
                  </span>
                  <span className="font-bold text-navy-900">{expert.startingPrice}</span>
                </div>
                <div className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 text-brand-500 shrink-0" /> {expert.location}
                </div>
                <button
                  type="button"
                  onClick={() => handleBookVisit(expert)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-navy-900 hover:bg-brand-600 text-white text-xs font-bold cursor-pointer transition"
                >
                  <CalendarCheck className="w-3.5 h-3.5" /> Book Visit (0% Fee)
                </button>
                {expert.phone && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <a
                      href={`tel:${expert.phone}`}
                      className="inline-flex items-center justify-center gap-1 py-1.5 rounded-xl bg-slate-100 text-navy-900 text-[11px] font-semibold"
                    >
                      <Phone className="w-3 h-3" /> Call
                    </a>
                    <a
                      href={`https://wa.me/${expert.whatsapp}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-[11px] font-semibold"
                    >
                      <MessageCircle className="w-3 h-3" /> WhatsApp
                    </a>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <h2 className="font-display text-xl sm:text-2xl font-bold text-navy-900 mb-5">
        Popular Service Packages
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
        {(dbConnected && liveServices.length > 0
          ? liveServices.map((s: any) => ({
              id: s.id,
              slug: s.id,
              category: s.category,
              title: s.service_name,
              description: s.additional_charges_note || MANDATORY_INSPECTION_DISCLOSURE,
              tagline: `₹${s.price_inr} Inspection Visit`,
              badge: 'Verified Rate Card',
              rating: null,
              reviewCount: 0,
              image:
                'https://images.unsplash.com/photo-1581578731548-c64645cc6952?w=700&auto=format&fit=crop&q=80',
            }))
          : []
        ).map((serv) => (
          <Link
            key={serv.id}
            href={`/services/${cleanSlug(serv.slug)}`}
            className="group bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-xl hover:border-brand-300 transition-all flex flex-col"
          >
            <div className="relative h-48 w-full overflow-hidden bg-slate-100">
              <img
                src={serv.image}
                alt={serv.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              {serv.badge && (
                <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs text-brand-700 text-[11px] font-bold px-2.5 py-1 rounded-full shadow-xs">
                  {serv.badge}
                </span>
              )}
              {serv.rating !== null && (
                <div className="absolute bottom-3 right-3 bg-[#062B2A]/85 backdrop-blur-xs text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-[#1FB592] text-[#1FB592]" />
                  <span>{serv.rating}</span>
                  <span className="text-slate-300 font-normal">({serv.reviewCount})</span>
                </div>
              )}
            </div>

            <div className="p-5 flex flex-col flex-1 justify-between">
              <div>
                <div className="text-[11px] font-bold text-brand-600 uppercase tracking-wider mb-1">
                  {serv.category}
                </div>
                <h2 className="text-lg font-bold text-slate-900 group-hover:text-brand-600 transition-colors">
                  {serv.title}
                </h2>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                  {serv.description || serv.tagline}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                    Doorstep Inspection
                  </span>
                  <span className="text-xs font-bold text-blue-600 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Free Booking
                  </span>
                </div>

                <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 group-hover:translate-x-1 transition-transform">
                  <span>Book Visit</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}
