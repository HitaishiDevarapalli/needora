'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, MapPin, Search, Store, Wrench } from 'lucide-react';
import GoldBadge from '@/components/GoldBadge';
import { Modal } from '@/components/ui/Controls';
import { useCity } from '@/components/home/hooks';
import { getClientAuthSession } from '@/lib/auth/clientSessionCache';
import { JOB_TYPES, jobPay, type Job } from '@/lib/jobs';
import { signInPath } from '@/lib/urls';

const KINDS = [['', 'All jobs'], ['shop', 'In shops'], ['service', 'In services']] as const;
const FIELD = 'mt-1.5 block w-full rounded-xl border border-[#CFDDD8] bg-white px-4 py-3 text-base font-normal outline-none focus:border-[#0B7268] focus:ring-4 focus:ring-[#0B7268]/10';
const MAIN = 'inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0B7268] px-6 font-semibold text-white hover:bg-[#095A54] disabled:opacity-60';

function posted(at: string) {
  const days = Math.floor((Date.now() - new Date(at).getTime()) / 86_400_000);
  return days < 1 ? 'Posted today' : days === 1 ? 'Posted yesterday' : days < 30 ? `Posted ${days} days ago` : `Posted ${new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
}

export default function JobBoard() {
  const params = useSearchParams();
  const city = useCity();
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState(params.get('q') || '');
  const [kind, setKind] = useState('');
  const [type, setType] = useState('');
  const [open, setOpen] = useState<Job | null>(null);

  useEffect(() => {
    fetch('/api/jobs', { cache: 'no-store' })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error);
        setJobs(body.jobs);
        const wanted = new URLSearchParams(window.location.search).get('job');
        if (wanted) setOpen(body.jobs.find((job: Job) => job.id === wanted) || null);
      })
      .catch(() => setError('We couldn’t load the jobs. Refresh the page to try again.'));
  }, []);

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    const near = (job: Job) => Number(Boolean(city) && job.city.toLowerCase().includes(city.toLowerCase()));
    return (jobs || [])
      .filter((job) => (!kind || job.kind === kind) && (!type || job.type === type))
      .filter((job) => { const text = `${job.title} ${job.description} ${job.business} ${job.city}`.toLowerCase(); return words.every((word) => text.includes(word)); })
      .sort((a, b) => near(b) - near(a));
  }, [jobs, query, kind, type, city]);

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="flex flex-1 items-center gap-3 rounded-xl border border-[#CFDDD8] px-4 focus-within:border-[#0B7268] focus-within:ring-4 focus-within:ring-[#0B7268]/10">
          <Search className="h-5 w-5 shrink-0 text-[#0B7268]" aria-hidden="true" /><span className="sr-only">Search jobs</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Job, shop or area" className="h-12 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-[#5F7773]" />
        </label>
        <select aria-label="Kind of job" value={type} onChange={(event) => setType(event.target.value)} className="h-[50px] rounded-xl border border-[#CFDDD8] bg-white px-4 text-base font-semibold">
          <option value="">Any hours</option>{Object.entries(JOB_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      <div className="mt-5 flex gap-6 border-b border-[#DAE5E1]" role="group" aria-label="Where">
        {KINDS.map(([value, label]) => <button key={value} type="button" aria-pressed={kind === value} onClick={() => setKind(value)} className={`-mb-px min-h-12 border-b-2 text-base ${kind === value ? 'border-[#0B7268] font-semibold text-[#0B7268]' : 'border-transparent font-medium text-[#546C68] hover:text-[#0B7268]'}`}>{label}</button>)}
      </div>

      {error ? <p role="alert" className="py-10 text-[#B42318]">{error}</p>
        : !jobs ? <p role="status" className="py-10 text-[#546C68]">Loading jobs…</p>
          : !shown.length ? (
            <div className="mt-8 rounded-2xl bg-[#F5F8F6] px-6 py-12 text-center">
              <h2 className="text-lg font-bold">{jobs.length ? 'No jobs match that' : 'No jobs yet'}</h2>
              <p className="mx-auto mt-1 max-w-md text-[#546C68]">{jobs.length ? 'Try another word, or look at all jobs.' : 'Shops and service partners will post their jobs here. Hiring yourself? Post one from your dashboard.'}</p>
              {jobs.length ? <button type="button" onClick={() => { setQuery(''); setKind(''); setType(''); }} className={`${MAIN} mt-5`}>See all jobs</button> : <Link href="/sell" className={`${MAIN} mt-5`}>List your business</Link>}
            </div>
          ) : (
            <ul>
              {shown.map((job) => {
                const Icon = job.kind === 'shop' ? Store : Wrench;
                return (
                  <li key={job.id} className="border-b border-[#E6EEEB]">
                    <button type="button" onClick={() => setOpen(job)} className="group flex w-full items-start gap-4 py-5 text-left">
                      {job.image ? <img src={job.image} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-xl border border-[#DAE5E1] object-cover sm:h-20 sm:w-20" /> : <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-[#E3F1EC] text-[#0B7268] sm:h-20 sm:w-20"><Icon className="h-7 w-7" aria-hidden="true" /></span>}
                      <span className="min-w-0 flex-1">
                        <span className="block text-lg font-semibold leading-snug group-hover:text-[#0B7268]">{job.title}</span>
                        <span className="mt-0.5 flex flex-wrap items-center gap-2 text-[15px] text-[#2C4643]">{job.business} {job.gold && <GoldBadge level={job.gold} />}</span>
                        <span className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-[#546C68]">
                          <span className="font-semibold text-[#0C2422]">{jobPay(job)}</span>
                          <span>{JOB_TYPES[job.type]}</span>
                          {(job.address || job.city) && <span className="inline-flex items-start gap-1.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{job.address || job.city}</span>}
                        </span>
                      </span>
                      <span className="hidden shrink-0 pt-1 text-sm text-[#546C68] sm:block">{posted(job.createdAt)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
      {open && <JobDialog job={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function JobDialog({ job, onClose }: { job: Job; onClose: () => void }) {
  const [step, setStep] = useState<'read' | 'form' | 'signin' | 'sent'>('read');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const start = async () => {
    setBusy(true);
    const { session } = await getClientAuthSession();
    setBusy(false);
    if (!session) { setStep('signin'); return; }
    setName(session.name || '');
    setPhone((session.phone || '').replace(/\D/g, '').slice(-10));
    setStep('form');
  };
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    const response = await fetch('/api/jobs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'apply', id: job.id, name, phone, note }) }).catch(() => null);
    const body = await response?.json().catch(() => null);
    setBusy(false);
    if (response?.ok) setStep('sent');
    else if (response?.status === 401) setStep('signin');
    else setError(body?.error || 'We couldn’t send your application. Check your connection and try again.');
  };
  return (
    <Modal label={job.title} onClose={onClose}>
      <h2 className="pr-10 text-xl font-bold leading-snug">{job.title}</h2>
      <p className="mt-1 text-[#546C68]"><Link href={job.href} className="font-semibold text-[#0B7268] hover:underline">{job.business}</Link>{job.city && `, ${job.city}`}</p>
      {step === 'read' && (
        <>
          <p className="mt-4 text-lg font-bold">{jobPay(job)}</p>
          <p className="text-[#546C68]">{JOB_TYPES[job.type]}, {job.openings === 1 ? '1 opening' : `${job.openings} openings`}. {posted(job.createdAt)}.</p>
          {job.description && <p className="mt-4 whitespace-pre-line leading-relaxed text-[#2C4643]">{job.description}</p>}
          <div className="mt-5 overflow-hidden rounded-2xl border border-[#DAE5E1]">
            {job.image && <img src={job.image} alt={job.business} className="h-44 w-full object-cover" />}
            <div className="p-4">
              <p className="font-semibold">{job.business}</p>
              {job.address && <p className="mt-0.5 text-[#546C68]">{job.address}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {job.directions && <a href={job.directions} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#CFDDD8] px-4 font-semibold hover:border-[#0B7268]"><MapPin className="h-4 w-4 text-[#0B7268]" aria-hidden="true" /> Directions</a>}
                <Link href={job.href} className="inline-flex min-h-11 items-center rounded-lg border border-[#CFDDD8] px-4 font-semibold hover:border-[#0B7268]">{job.kind === 'shop' ? 'See the shop' : 'See the business'}</Link>
              </div>
            </div>
          </div>
          <p className="mt-5 text-sm text-[#546C68]">Never pay anyone to get a job. If someone asks for money, <Link href="/contact" className="font-semibold text-[#0B7268] underline">tell us</Link>.</p>
          <button type="button" disabled={busy} onClick={() => void start()} className={`${MAIN} mt-5 w-full`}>Apply</button>
        </>
      )}
      {step === 'signin' && (
        <>
          <p className="mt-5 leading-relaxed text-[#2C4643]">Sign in first, so the business knows who is applying and you can follow your application.</p>
          <Link href={signInPath(`/jobs?job=${job.id}`)} className={`${MAIN} mt-5 w-full`}>Sign in to apply</Link>
        </>
      )}
      {step === 'form' && (
        <form onSubmit={send} className="mt-5 space-y-4">
          <label className="block text-[15px] font-semibold">Your name<input required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} className={FIELD} /></label>
          <label className="block text-[15px] font-semibold">Mobile number<input required type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} title="A 10-digit mobile number" autoComplete="tel-national" value={phone} onChange={(event) => setPhone(event.target.value.replace(/\D/g, ''))} className={FIELD} /></label>
          <label className="block text-[15px] font-semibold">About you <span className="font-normal text-[#546C68]">(optional)</span><textarea rows={4} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Your experience, and when you can start" className={FIELD} /></label>
          {error && <p role="alert" className="font-medium text-[#B42318]">{error}</p>}
          <button disabled={busy} className={`${MAIN} w-full`}>{busy ? 'Sending…' : 'Send application'}</button>
          <p className="text-sm text-[#546C68]">Only {job.business} sees your number.</p>
        </form>
      )}
      {step === 'sent' && (
        <div role="status" className="mt-6 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[#0B7268]" aria-hidden="true" />
          <p className="mt-3 text-lg font-bold">Application sent</p>
          <p className="mt-1 text-[#546C68]">{job.business} will call you if they want to meet you.</p>
          <Link href="/profile/jobs" className={`${MAIN} mt-5`}>See my applications</Link>
        </div>
      )}
    </Modal>
  );
}
