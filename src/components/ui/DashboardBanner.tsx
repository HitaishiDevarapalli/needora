import GoldBadge from '@/components/GoldBadge';
import type { ReactNode } from 'react';

interface DashboardBannerProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  badgeText?: string;
  gold?: string | false;
  rightSlot?: ReactNode;
}

/** Page heading shared by the customer, shop and service dashboards. */
export default function DashboardBanner({ eyebrow, title, subtitle, badgeText, gold, rightSlot }: DashboardBannerProps) {
  return (
    <header className="flex flex-col justify-between gap-3 text-[#0C2422] md:flex-row md:items-center">
      <div className="flex max-w-2xl items-start gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 text-sm text-[#546C68]">
            <span>{eyebrow}</span>
            {gold && <GoldBadge level={gold} />}
            {badgeText && <span className="rounded-md bg-[#E3F1EC] px-2 py-0.5 text-xs font-semibold capitalize text-[#095A54]">{badgeText}</span>}
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-[28px]">{title}</h1>
          <p className="mt-1 max-w-xl text-base text-[#546C68]">{subtitle}</p>
        </div>
      </div>
      {rightSlot && <div className="flex shrink-0 flex-wrap items-center gap-2">{rightSlot}</div>}
    </header>
  );
}
