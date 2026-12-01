'use client';

import React from 'react';
import { Search, Store, MessageCircle } from 'lucide-react';

export default function HowItWorksSection() {
  const steps = [
    {
      step: '01',
      title: 'Search what you need',
      description:
        'Pick your neighborhood and search by service, shop, or ask Dora AI in English, Telugu, or Hindi.',
      icon: Search,
    },
    {
      step: '02',
      title: 'Compare local businesses',
      description:
        'Check verified contact details, customer ratings, and exact distance from your area.',
      icon: Store,
    },
    {
      step: '03',
      title: 'Connect directly for free',
      description:
        'Call, message on WhatsApp, or send a free enquiry straight to the merchant with zero platform fees.',
      icon: MessageCircle,
    },
  ];

  return (
    <section id="how-it-works" className="py-16 bg-white border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            How it works
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-1">
            Three simple steps to reach trusted neighborhood businesses directly.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-brand-600 text-white flex items-center justify-center shadow-xs">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-bold text-brand-600 bg-brand-50 border border-brand-100 px-3 py-1 rounded-full">
                      Step {item.step}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
