'use client';

import React, { useState } from 'react';
import { Star, CheckCircle2 } from 'lucide-react';
import { accountRequest } from '@/hooks/useAccountRecords';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';

export default function ProfileFeedbackPage() {
  const [rating, setRating] = useState(5);
  const [feedbackType, setFeedbackType] = useState<'general' | 'bug_report' | 'merchant_review' | 'feature_request'>('general');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await accountRequest('feedback', 'POST', { rating, feedbackType, text });
      setSubmitted(true); setText(''); setError('');
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to submit feedback.'); }
  };

  return (
    <ProfileSubpageShell
      error={error}
      title="Give feedback"
      subtitle="Tell us what works, what doesn’t and what’s missing."
    >
      <form onSubmit={submit} className="max-w-lg space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase text-slate-500 mb-2">Rating (1–5 Stars)</label>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                type="button"
                aria-label={`${s} ${s === 1 ? 'star' : 'stars'}`}
                aria-pressed={rating === s}
                onClick={() => setRating(s)}
                className={`rounded-xl border p-2.5 transition ${
                  rating >= s ? 'border-blue-300 bg-blue-50 text-blue-500' : 'border-slate-200 text-slate-300'
                }`}
              >
                <Star className="h-5 w-5 fill-current" />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-500">Category</label>
          <select
            aria-label="Category"
            value={feedbackType}
            onChange={(e) => setFeedbackType(e.target.value as typeof feedbackType)}
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900"
          >
            <option value="general">General Experience</option>
            <option value="bug_report">Bug Report</option>
            <option value="merchant_review">Merchant Experience</option>
            <option value="feature_request">Feature Request</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-500">Comments</label>
          <textarea
            aria-label="Comments"
            rows={4}
            required
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Describe your feedback in detail…"
            className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm text-navy-900 outline-none focus:border-navy-900"
          />
        </div>

        {submitted && (
          <p className="flex items-center gap-1.5 rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-xs font-bold text-blue-700">
            <CheckCircle2 className="h-4 w-4" /> Thank you! Your feedback has been recorded.
          </p>
        )}

        <button
          type="submit"
          className="rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-navy-800"
        >
          Submit Feedback
        </button>
      </form>
    </ProfileSubpageShell>
  );
}
