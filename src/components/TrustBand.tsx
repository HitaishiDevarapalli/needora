'use client';

import React from 'react';
import { CheckCircle2, BadgeIndianRupee, MessageCircle, ShieldCheck } from 'lucide-react';

export default function TrustBand() {
  const guarantees = [
    {
      icon: CheckCircle2,
      label: '100% free enquiries',
    },
    {
      icon: BadgeIndianRupee,
      label: 'Zero middleman fees',
    },
    {
      icon: MessageCircle,
      label: 'Direct WhatsApp alerts',
    },
    {
      icon: ShieldCheck,
      label: 'Verified local businesses',
    },
  ];

  return (
    <section className="bg-brand-50/70 border-y border-brand-100 py-4">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {guarantees.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center gap-2.5 sm:justify-center text-slate-800"
              >
                <div className="w-8 h-8 rounded-lg bg-white border border-brand-100 text-accent-600 flex items-center justify-center shrink-0 shadow-2xs">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-xs sm:text-sm font-semibold tracking-tight">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
