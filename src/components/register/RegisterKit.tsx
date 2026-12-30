'use client';

import React, { useId } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, CheckCircle2, ChevronDown, ChevronLeft, Loader2, X, type LucideIcon } from 'lucide-react';
import NeedoraLogo from '@/components/NeedoraLogo';
import { isMobile, mobileDigits, spacedMobile } from '@/lib/phone';

export const BOX =
  'w-full rounded-xl border bg-white text-[15px] text-[#0C2422] transition focus-within:border-[#0B7268] focus-within:ring-4 focus-within:ring-[#0B7268]/10';
const line = (error?: string) => (error ? 'border-[#DC2626]' : 'border-[#CFDDD8]');
const BARE = 'min-w-0 focus-visible:outline-none flex-1 bg-transparent text-[16px] outline-none placeholder:text-[#7B918C] sm:text-[15px]';

/** White page with the way back, the steps, and a way out. */
export function RegisterShell({ step, onBack, signedIn, signInHref, children }: {
  step: 1 | 2 | 3; onBack: () => void; signedIn: boolean; signInHref: string; children: React.ReactNode;
}) {
  const steps = ['Basic details', 'Business info', 'Done'];
  return (
    <div className="min-h-screen bg-white text-[#0C2422]">
      <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
        <button type="button" onClick={onBack} className="inline-flex min-h-11 min-w-20 items-center gap-1 text-[15px] font-semibold hover:text-[#0B7268]">
          <ChevronLeft className="h-[18px] w-[18px]" /> Back
        </button>
        <Link href="/" aria-label="Needora home"><NeedoraLogo /></Link>
        <div className="flex min-w-20 items-center justify-end gap-2">
          {!signedIn && <Link href={signInHref} className="text-[15px] font-semibold hover:text-[#0B7268]">Sign in</Link>}
          <Link href="/" aria-label="Close registration" className="grid h-11 w-9 place-items-center text-[#546C68] hover:text-[#0C2422]"><X className="h-5 w-5" /></Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[600px] px-4 pb-24 pt-4 sm:px-6">
        <ol className="mb-9 flex items-start" aria-label="Registration steps">
          {steps.map((label, index) => {
            const number = index + 1;
            const done = number < step || step === 3;
            return (
              <React.Fragment key={label}>
                {index > 0 && <li aria-hidden="true" className={`mt-[17px] h-0.5 flex-1 ${number <= step ? 'bg-[#0E8A6B]' : 'bg-[#DAE5E1]'}`} />}
                <li aria-current={number === step ? 'step' : undefined} className="flex w-24 flex-col items-center gap-1.5 text-center">
                  <span className={`grid h-9 w-9 place-items-center rounded-full text-sm font-bold ${done ? 'bg-[#0E8A6B] text-white' : number === step ? 'bg-[#062B2A] text-white' : 'border-2 border-[#DAE5E1] text-[#546C68]'}`}>
                    {done ? <Check className="h-[18px] w-[18px]" strokeWidth={3} /> : number}
                  </span>
                  <span className={`text-[13px] ${number === step ? 'font-bold' : 'font-medium text-[#546C68]'}`}>{label}</span>
                </li>
              </React.Fragment>
            );
          })}
        </ol>
        {children}
      </main>
    </div>
  );
}

export function StepTitle({ title, about }: { title: string; about: string }) {
  return (
    <div className="mb-7">
      <h1 className="text-[26px] font-bold leading-tight">{title}</h1>
      <p className="mt-1.5 text-[15px] text-[#546C68]">{about}</p>
    </div>
  );
}

export function Label({ htmlFor, children }: { htmlFor?: string; children: React.ReactNode }) {
  const className = 'mb-2 block text-[14px] font-semibold text-[#0C2422]';
  return htmlFor ? <label htmlFor={htmlFor} className={className}>{children}</label> : <p className={className}>{children}</p>;
}

export function Note({ id, error, children }: { id?: string; error?: string; children?: React.ReactNode }) {
  if (!error && !children) return null;
  return <p id={id} className={`mt-2 text-[13px] leading-snug ${error ? 'font-semibold text-[#B91C1C]' : 'text-[#546C68]'}`}>{error || children}</p>;
}

type FieldProps = { label: string; icon: LucideIcon; hint?: React.ReactNode; error?: string; className?: string; end?: React.ReactNode };

export function TextField({ label, icon: Icon, hint, error, className, end, ...input }: FieldProps & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      <div className={`${BOX} ${line(error)} flex h-[52px] items-center gap-3 px-4`}>
        <Icon className="h-[18px] w-[18px] shrink-0 text-[#546C68]" aria-hidden="true" />
        <input id={id} aria-invalid={Boolean(error)} aria-describedby={hint || error ? `${id}-note` : undefined} {...input} className={`${BARE} h-full read-only:text-[#546C68]`} />
        {end}
      </div>
      <Note id={`${id}-note`} error={error}>{hint}</Note>
    </div>
  );
}

export function SelectField({ label, icon: Icon, hint, error, className, children, ...select }: Omit<FieldProps, 'end'> & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      <div className={`${BOX} ${line(error)} relative flex h-[52px] items-center`}>
        <Icon className="pointer-events-none absolute left-4 h-[18px] w-[18px] text-[#546C68]" aria-hidden="true" />
        <select id={id} aria-invalid={Boolean(error)} aria-describedby={hint || error ? `${id}-note` : undefined} {...select} className={`h-full w-full min-w-0 appearance-none truncate focus-visible:outline-none rounded-xl bg-transparent pl-[46px] pr-11 text-[16px] outline-none sm:text-[15px] ${select.value ? '' : 'text-[#7B918C]'}`}>
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-4 h-[18px] w-[18px] text-[#546C68]" aria-hidden="true" />
      </div>
      <Note id={`${id}-note`} error={error}>{hint}</Note>
    </div>
  );
}

export function AreaField({ label, hint, error, ...area }: { label: string; hint?: string; error?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <textarea id={id} rows={3} aria-invalid={Boolean(error)} aria-describedby={hint || error ? `${id}-note` : undefined} {...area} className={`${BOX} ${line(error)} block px-4 py-3 text-[16px] outline-none focus-visible:outline-none placeholder:text-[#7B918C] focus:border-[#0B7268] sm:text-[15px]`} />
      <Note id={`${id}-note`} error={error}>{hint}</Note>
    </div>
  );
}

export function Flag() {
  return (
    <svg viewBox="0 0 24 16" className="h-4 w-6 shrink-0 rounded-[3px] ring-1 ring-black/10" aria-hidden="true">
      <path fill="#fff" d="M0 0h24v16H0z" /><path fill="#FF9933" d="M0 0h24v5.33H0z" /><path fill="#138808" d="M0 10.67h24V16H0z" />
      <circle cx="12" cy="8" r="1.9" fill="none" stroke="#000080" strokeWidth=".6" /><circle cx="12" cy="8" r=".5" fill="#000080" />
    </svg>
  );
}

/** Keeps just the ten digits; +91 is always there. */
export function PhoneField({ label = 'Mobile number', value, onChange, hint, error, locked, verified, name = 'phone', autoFocus }: {
  label?: string; value: string; onChange?: (digits: string) => void; hint?: React.ReactNode; error?: string; locked?: boolean; verified?: boolean; name?: string; autoFocus?: boolean;
}) {
  const id = useId();
  const digits = mobileDigits(value);
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <div className={`${BOX} ${verified ? 'border-[#0E8A6B]' : line(error)} flex h-[52px] items-center overflow-hidden ${locked ? 'bg-[#F5F8F6]' : ''}`}>
        <span className="flex h-full items-center gap-2 border-r border-[#DAE5E1] bg-[#F5F8F6] px-3.5 font-semibold"><Flag /> +91</span>
        <input
          id={id} name={name} type="tel" inputMode="numeric" autoComplete="tel-national" required readOnly={locked} autoFocus={autoFocus}
          placeholder="98765 43210" value={spacedMobile(digits)} maxLength={16}
          onChange={(event) => {
            event.target.setCustomValidity('');
            onChange?.(mobileDigits(event.target.value));
          }}
          onInvalid={(event) => event.currentTarget.setCustomValidity('Enter your 10-digit mobile number.')}
          pattern="[6-9][0-9]{4} [0-9]{5}"
          aria-invalid={Boolean(error)} aria-describedby={hint || error ? `${id}-note` : undefined}
          className={`${BARE} h-full px-4 font-medium tracking-wide`}
        />
        {(verified || (!locked && isMobile(digits))) && <CheckCircle2 className="mr-4 h-5 w-5 shrink-0 text-[#0E8A6B]" aria-hidden="true" />}
      </div>
      <Note id={`${id}-note`} error={error}>{hint}</Note>
    </div>
  );
}

/** Six boxes drawn over one real input, so pasting and the phone's own code suggestion both work. */
export function CodeInput({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  return (
    <div className="group relative mx-auto grid w-full max-w-[320px] grid-cols-6 gap-2">
      {Array.from({ length: 6 }, (_, index) => (
        <span key={index} aria-hidden="true" className={`grid h-[52px] place-items-center rounded-xl border bg-white text-xl font-bold ${index === Math.min(value.length, 5) ? 'border-[#CFDDD8] group-focus-within:border-[#0B7268] group-focus-within:ring-4 group-focus-within:ring-[#0B7268]/10' : 'border-[#CFDDD8]'}`}>{value[index] || ''}</span>
      ))}
      <input
        aria-label="6-digit code" inputMode="numeric" autoComplete="one-time-code" autoFocus value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, 6))}
        className="absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent opacity-0"
      />
    </div>
  );
}

export function ChoiceCards<T extends string>({ label, name, options, value, onChange, error }: {
  label: string; name: string; options: { id: T; title: string; about: string }[]; value: T | ''; onChange: (id: T) => void; error?: string;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-[14px] font-semibold">{label}</legend>
      <div className="grid gap-2.5">
        {options.map((option) => (
          <label key={option.id} className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#0B7268]/20 ${value === option.id ? 'border-[#0B7268] bg-[#F1F8F5]' : `${line(error)} hover:border-[#8FB0A8]`}`}>
            <input type="radio" required name={name} value={option.id} checked={value === option.id} onChange={() => onChange(option.id)} className="sr-only" />
            <span>
              <span className="block text-[15px] font-semibold">{option.title}</span>
              <span className="mt-0.5 block text-[13px] leading-snug text-[#546C68]">{option.about}</span>
            </span>
            {value === option.id && <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0B7268]" aria-hidden="true" />}
          </label>
        ))}
      </div>
      <Note error={error} />
    </fieldset>
  );
}

export function ConfirmBox({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: React.ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#CFDDD8] p-4 text-[14px] leading-relaxed text-[#2C4643]">
      <input type="checkbox" required checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0" />
      <span>{children}</span>
    </label>
  );
}

export function Problem({ children }: { children?: React.ReactNode }) {
  return children ? <div role="alert" className="rounded-xl bg-[#FEF2F2] px-4 py-3 text-[14px] font-semibold text-[#991B1B]">{children}</div> : null;
}

export function StepActions({ onBack, busy, busyLabel, children }: { onBack?: () => void; busy?: boolean; busyLabel?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 border-t border-[#E4ECE9] pt-6">
      {onBack && (
        <button type="button" onClick={onBack} className="inline-flex min-h-[52px] items-center gap-1 px-4 text-[15px] font-semibold hover:text-[#0B7268]">
          <ChevronLeft className="h-[18px] w-[18px]" /> Back
        </button>
      )}
      <button type="submit" disabled={busy} className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#062B2A] px-6 text-[16px] font-bold text-white hover:bg-[#0B7268]">
        {busy && <Loader2 className="h-[18px] w-[18px] animate-spin" />}
        {busy ? busyLabel || 'Please wait…' : children}
        {!busy && <ArrowRight className="h-[18px] w-[18px]" />}
      </button>
    </div>
  );
}
