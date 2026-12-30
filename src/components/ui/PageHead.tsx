import type { ReactNode } from 'react';

/** The title at the top of a public page. */
export default function PageHead({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[#0C2422] sm:text-[32px]">{title}</h1>
        {text && <p className="mt-1.5 max-w-2xl text-base text-[#546C68]">{text}</p>}
      </div>
      {action}
    </div>
  );
}
