import type { ReactNode } from 'react';

interface DashboardBannerProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  badgeText?: string;
  rightSlot?: ReactNode;
  icon?: ReactNode;
}

/** Page heading shared by the customer, shop and service dashboards. */
export default function DashboardBanner({ eyebrow, title, subtitle, badgeText, rightSlot, icon }: DashboardBannerProps) {
  return (
    <header className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DAE5E1] bg-white p-5 text-[#0C2422] sm:p-6 md:flex-row md:items-center">
      <div className="flex max-w-2xl items-start gap-4">
        {icon && <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E3F1EC] text-[#0B7268]">{icon}</div>}
        <div>
          <div className="flex flex-wrap items-center gap-2.5 text-sm text-[#546C68]">
            <span>{eyebrow}</span>
            {badgeText && <span className="rounded-md bg-[#E3F1EC] px-2 py-0.5 text-xs font-semibold capitalize text-[#095A54]">{badgeText}</span>}
          </div>
          <h1 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-[#546C68]">{subtitle}</p>
        </div>
      </div>
      {rightSlot && <div className="flex shrink-0 flex-wrap items-center gap-2">{rightSlot}</div>}
    </header>
  );
}
