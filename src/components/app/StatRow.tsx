'use client';

export interface Stat { label: string; value: number | string; onOpen?: () => void }

/** The figures at the top of a dashboard. A figure with its own section opens it. */
export default function StatRow({ stats }: { stats: Stat[] }) {
  return (
    <ul className={`grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#DAE5E1] bg-[#DAE5E1] ${stats.length % 4 ? 'sm:grid-cols-3' : 'lg:grid-cols-4'}`}>
      {stats.map(({ label, value, onOpen }) => {
        const inside = (
          <>
            <span className="block text-2xl font-bold tabular-nums sm:text-3xl">{typeof value === 'number' ? value.toLocaleString('en-IN') : value}</span>
            <span className="mt-0.5 block text-[15px] text-[#546C68]">{label}</span>
          </>
        );
        return (
          <li key={label} className="grid flex-1 bg-white">
            {onOpen ? <button type="button" onClick={onOpen} className="p-4 text-left hover:bg-[#F5F8F6] sm:p-6">{inside}</button> : <div className="p-4 sm:p-6">{inside}</div>}
          </li>
        );
      })}
    </ul>
  );
}
