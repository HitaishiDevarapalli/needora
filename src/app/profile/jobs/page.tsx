'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AccountShell, { Nothing, StatusTag, Trouble } from '@/components/app/AccountShell';
import { APPLICATION, jobPay, type Job } from '@/lib/jobs';

export default function MyJobsPage() {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    fetch('/api/jobs?view=applied', { cache: 'no-store' })
      .then(async (response) => { const body = await response.json(); if (!response.ok) throw new Error(body.error); setJobs(body.jobs); })
      .catch((problem) => setError(problem.message || 'We couldn’t load your applications.'));
  }, []);
  return (
    <AccountShell title="Job applications" subtitle="Jobs you applied for, and what the business said.">
      {error && <Trouble>{error}</Trouble>}
      {!jobs && !error && <p role="status" className="text-[#546C68]">Loading…</p>}
      {jobs?.length === 0 && <Nothing title="No applications yet" text="Find work in shops and services near you." href="/jobs" action="Find jobs" />}
      {jobs && jobs.length > 0 && (
        <ul className="border-t border-[#E6EEEB]">
          {jobs.map((job) => (
            <li key={job.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6EEEB] py-4">
              <span><strong className="block text-base">{job.title}</strong><span className="text-[#546C68]"><Link href={job.href} className="font-semibold text-[#0B7268] hover:underline">{job.business}</Link>, {jobPay(job)}</span></span>
              <span className="text-right"><StatusTag status={job.applied === 'new' ? 'Sent' : APPLICATION[job.applied!]} /><span className="mt-1 block text-sm text-[#546C68]">Applied {new Date(job.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span></span>
            </li>
          ))}
        </ul>
      )}
    </AccountShell>
  );
}
