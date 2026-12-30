import Link from 'next/link';
import type { ComponentType } from 'react';

export interface Tab {
  label: string;
  icon: ComponentType<{ className?: string }>;
  current: boolean;
  count?: number;
  href?: string;
  onSelect?: () => void;
}

/** The row of buttons along the bottom of the phone app. Hidden on computers. */
export default function TabBar({ label, tabs }: { label: string; tabs: Tab[] }) {
  return (
    <nav className="app-tabs" aria-label={label}>
      {tabs.map(({ label: name, icon: Icon, current, count, href, onSelect }) => {
        const content = (
          <>
            <span className="app-tab-icon"><Icon className="h-[22px] w-[22px]" />{!!count && <b>{count > 99 ? '99+' : count}</b>}</span>
            {name}
          </>
        );
        return href
          ? <Link key={name} href={href} aria-current={current ? 'page' : undefined}>{content}</Link>
          : <button key={name} type="button" aria-current={current ? 'page' : undefined} onClick={onSelect}>{content}</button>;
      })}
    </nav>
  );
}
