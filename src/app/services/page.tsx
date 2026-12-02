import React from 'react';
import Link from 'next/link';
import { POPULAR_SERVICES } from '@/data/mockData';
import { SERVICE_CATEGORIES, SERVICE_EXPERTS } from '@/data/futuristicCatalog';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Star, ArrowRight, ArrowLeft, ShieldCheck, Clock, CheckCircle2, MapPin, Phone, MessageCircle } from 'lucide-react';

export const metadata = {
  title: 'All Services — Needora',
  description: 'Explore on-demand doorstep home services, food delivery, beauty, repairs, and coaching.',
};

export default function ServicesPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Breadcrumb & Title */}
        <div className="mb-8">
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
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Explore All Local Services
          </h1>
          <p className="text-sm sm:text-base text-slate-500 mt-2 max-w-2xl">
            Verified, police-checked professionals and hygiene-certified stores delivered right to your doorstep across Hyderabad, Bengaluru, and major metro hubs.
          </p>
        </div>

        {/* 8 Service Categories */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 no-scrollbar">
          <span className="text-xs font-bold text-navy-900 shrink-0">Categories:</span>
          <Link
            href="/services"
            className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-brand-500 text-white shrink-0"
          >
            All Services
          </Link>
          {SERVICE_CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={`/services?cat=${encodeURIComponent(cat.slug)}`}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-slate-200 text-navy-800 hover:border-brand-500 hover:text-brand-600 shrink-0 transition-colors"
            >
              {cat.name}
            </Link>
          ))}
        </div>

        {/* Verified Service Experts */}
        <h2 className="font-display text-xl sm:text-2xl font-bold text-navy-900 mb-5">
          Top Verified Service Experts Nearby
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-14">
          {SERVICE_EXPERTS.map((expert) => (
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
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    </div>
                    <p className="text-[11px] font-medium text-brand-600 truncate">{expert.role}</p>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      <span className="font-bold text-navy-900">{expert.rating}</span>
                      <span>({expert.jobsCompleted} jobs)</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {expert.skills.slice(0, 3).map((s) => (
                    <span key={s} className="px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-medium text-navy-800">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-semibold">
                    <Clock className="w-3 h-3" /> {expert.availability}
                  </span>
                  <span className="font-bold text-navy-900">{expert.startingPrice}</span>
                </div>
                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-brand-500" /> {expert.location}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <a
                    href={`tel:${expert.phone}`}
                    className="inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-slate-100 text-navy-900 text-xs font-semibold"
                  >
                    <Phone className="w-3.5 h-3.5" /> Call
                  </a>
                  <a
                    href={`https://wa.me/${expert.whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>

        <h2 className="font-display text-xl sm:text-2xl font-bold text-navy-900 mb-5">
          Popular Service Packages
        </h2>
        {/* Services Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
          {POPULAR_SERVICES.map((serv) => (
            <Link
              key={serv.id}
              href={`/services/${serv.slug}`}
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
                <div className="absolute bottom-3 right-3 bg-slate-900/80 backdrop-blur-xs text-white text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span>{serv.rating}</span>
                  <span className="text-slate-400 font-normal">({serv.reviewCount})</span>
                </div>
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
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Merchant Connection</span>
                    <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> Free Enquiry
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 group-hover:translate-x-1 transition-transform">
                    <span>Send Enquiry</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>

      </main>

      <Footer />
    </div>
  );
}
