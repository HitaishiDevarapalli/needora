'use client';

import React from 'react';
import { motion } from 'framer-motion';
import Interactive3DCard from '@/components/ui/Interactive3DCard';
import Portal3DScene from '@/components/three/Portal3DScene';

interface Dashboard3DBannerProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  badgeText?: string;
  rightSlot?: React.ReactNode;
  icon?: React.ReactNode;
  accent?: 'emerald' | 'mint' | 'teal';
}

/**
 * Shared 3D WebGL portal banner across Customer, Retailer, Service Partner, and Admin dashboards.
 */
export default function Dashboard3DBanner({
  eyebrow,
  title,
  subtitle,
  badgeText,
  rightSlot,
  icon,
  accent = 'emerald',
}: Dashboard3DBannerProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <Interactive3DCard intensity={2.2} className="rounded-3xl">
        <div className="relative overflow-hidden rounded-3xl border border-[rgba(11, 24, 48,0.16)] border-t-2 border-t-[#2563EB]/45 bg-white p-5 sm:p-7 text-[#0B1830] shadow-[0_14px_34px_-24px_rgba(11, 24, 48,0.22)]">
        {/* Subtle 3D WebGL accent on right */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 h-48 w-48 sm:h-56 sm:w-64 opacity-25"
        >
          <Portal3DScene accent={accent} />
        </div>

        {/* Clean white readability veil */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white via-white/90 to-white/40"
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4 max-w-2xl">
            {icon && (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F5F8FC] border border-[#0B1830]/15 text-[#0B1830]">
                {icon}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-block text-[10.5px] font-bold uppercase tracking-[0.2em] text-[#0B1830]">
                  {eyebrow}
                </span>
                {badgeText && (
                  <span className="rounded-full border border-[#0B1830]/20 bg-[#F5F8FC] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0B1830]">
                    {badgeText}
                  </span>
                )}
              </div>
              <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#0B1830] mt-1.5 tracking-tight">
                {title}
              </h1>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1 max-w-xl leading-relaxed">
                {subtitle}
              </p>
            </div>
          </div>

          {rightSlot && (
            <div className="flex flex-wrap items-center gap-2 shrink-0 relative z-20">
              {rightSlot}
            </div>
          )}
        </div>
      </div>
    </Interactive3DCard>
    </motion.div>
  );
}
