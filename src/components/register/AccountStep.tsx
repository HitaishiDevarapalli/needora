'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import type { UnifiedUserSession } from '@/lib/rbac';
import { getPasswordRequirements, getPasswordStrength, isStrongPassword, PASSWORD_REQUIREMENTS } from '@/lib/auth/validation';
import { isMobile, mobileDigits } from '@/lib/phone';
import { isValidPersonName } from '@/lib/trValidation';
import { PhoneField, Problem, StepActions, StepTitle, TextField } from './RegisterKit';
import VerifyMobile, { otpRequest } from './VerifyMobile';

export type AccountValues = { name: string; email: string; phone: string };
export type AccountErrors = Partial<Record<keyof AccountValues, string>>;

const LEVEL = { weak: 25, light: 50, medium: 75, strong: 100 };

/** Step 1. Creates the account for someone new; for someone signed in it only confirms how to reach them. */
export default function AccountStep({ signedIn, values, errors, problem, returnTo, board, onChange, onSession, onDone }: {
  signedIn: boolean; values: AccountValues; errors: AccountErrors; problem?: string; returnTo: string; board: 'retailer' | 'service';
  onChange: (values: Partial<AccountValues>) => void; onSession: (session: UnifiedUserSession) => void; onDone: () => void;
}) {
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [own, setOwn] = useState<AccountErrors & { password?: string; again?: string }>({});
  const [failure, setFailure] = useState('');
  const [exists, setExists] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [verified, setVerified] = useState('');
  const [shownCode, setShownCode] = useState('');

  const phone = mobileDigits(values.phone);
  const met = getPasswordRequirements(password);
  const strength = getPasswordStrength(password);
  const signIn = `/login?next=${encodeURIComponent(returnTo)}&email=${encodeURIComponent(values.email.trim())}`;
  const set = (patch: Partial<AccountValues>) => {
    setOwn({});
    onChange(patch);
  };

  const post = async (path: string, body: object) => {
    const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return { response, data: await response.json().catch(() => ({})) };
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    const wrong: typeof own = {};
    if (!isValidPersonName(values.name)) wrong.name = 'Use letters, spaces, apostrophes or hyphens only.';
    if (!isMobile(phone)) wrong.phone = 'Enter a real 10-digit mobile number.';
    if (!signedIn && !isStrongPassword(password)) wrong.password = 'The password needs everything on the list below.';
    if (!signedIn && password !== again) wrong.again = 'The two passwords don’t match.';
    setOwn(wrong);
    setFailure('');
    setExists(false);
    if (Object.keys(wrong).length) return;
    setBusy(true);
    try {
      if (!signedIn) {
        const email = values.email.trim().toLowerCase();
        const created = await post('/api/auth/register', { email, password, name: values.name.trim() });
        if (created.data.checkRequired) {
          window.location.assign('/security-check?next=' + encodeURIComponent(returnTo));
          return;
        }
        if (created.data.accountExists || created.response.status === 409) {
          setExists(true);
          return;
        }
        if (!created.response.ok) throw new Error(created.data.error || 'We couldn’t create the account. Please try again.');
        const entered = created.data.session ? created : await post('/api/auth/login', { email, password, rememberMe: true, loginBoard: board });
        if (!entered.data.session) throw new Error(entered.data.error || 'Your account is ready. Sign in to continue.');
        window.dispatchEvent(new Event('needora_auth_update'));
        onSession(entered.data.session);
      }
      if (verified !== phone) {
        const sent = await otpRequest({ action: 'send', purpose: 'confirm', phone });
        setShownCode(sent.screenCode || '');
        setCodeSent(true);
        return;
      }
      onDone();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'We couldn’t reach Needora. Check your connection.');
    } finally {
      setBusy(false);
    }
  };

  if (codeSent) {
    return (
      <>
        <StepTitle title="Verify your mobile" about="Customers will call and message this number." />
        <VerifyMobile
          phone={phone}
          purpose="confirm"
          shownCode={shownCode}
          onVerified={() => { setVerified(phone); setCodeSent(false); onDone(); }}
          onChangeNumber={() => setCodeSent(false)}
        />
      </>
    );
  }

  const eye = (
    <button type="button" onClick={() => setShow((value) => !value)} aria-label={show ? 'Hide passwords' : 'Show passwords'} className="-mr-2 grid h-10 w-10 shrink-0 place-items-center text-[#546C68]">
      {show ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
    </button>
  );
  return (
    <form onSubmit={submit} className="space-y-6">
      <StepTitle title="Account details" about={signedIn ? 'Check how we and your customers can reach you.' : 'Set up your partner account to manage your listing.'} />
      <Problem>{problem}</Problem>
      <TextField label="Owner’s full name" icon={User} name="ownerName" required minLength={2} maxLength={100} autoComplete="name" placeholder="As on your ID" value={values.name} onChange={(e) => set({ name: e.target.value })} hint="Use the name on your documents. A different name can hold up approval." error={own.name || errors.name} />
      <TextField label="Email" icon={Mail} name="email" type="email" required autoComplete="email" placeholder="you@example.com" value={values.email} onChange={(e) => set({ email: e.target.value })} error={errors.email} />
      {!signedIn && (
        <>
          <div>
            <TextField label="Create password" icon={Lock} type={show ? 'text' : 'password'} required maxLength={128} autoComplete="new-password" placeholder="At least 8 characters" value={password} onChange={(e) => { setOwn({}); setPassword(e.target.value); }} error={own.password} end={eye} />
            {password && (
              <div className="mt-3" aria-live="polite">
                <div className="flex items-center gap-3">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E4ECE9]"><span className={`block h-full rounded-full transition-all ${strength === 'weak' ? 'bg-[#DC2626]' : strength === 'light' ? 'bg-[#D97706]' : 'bg-[#0E8A6B]'}`} style={{ width: `${LEVEL[strength]}%` }} /></span>
                  <span className="text-[13px] font-bold capitalize text-[#2C4643]">{strength === 'light' ? 'Fair' : strength === 'medium' ? 'Good' : strength}</span>
                </div>
                <ul className="mt-3 grid gap-x-4 gap-y-1.5 text-[13px] sm:grid-cols-2">
                  {PASSWORD_REQUIREMENTS.map(({ id, label }) => (
                    <li key={id} className={`flex items-center gap-2 ${met[id] ? 'text-[#0B7553]' : 'text-[#546C68]'}`}><Check className={`h-4 w-4 ${met[id] ? '' : 'opacity-30'}`} />{label}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <TextField label="Confirm password" icon={Lock} type={show ? 'text' : 'password'} required maxLength={128} autoComplete="new-password" placeholder="Type it again" value={again} onChange={(e) => { setOwn({}); setAgain(e.target.value); }} error={own.again} />
        </>
      )}
      <PhoneField value={values.phone} onChange={(digits) => set({ phone: digits })} verified={Boolean(verified) && verified === phone} hint={verified !== phone ? 'You will confirm this number with a code.' : 'Customers will call this number.'} error={own.phone || errors.phone} />
      {exists && <Problem>This email already has a Needora account. <Link href={signIn} className="underline">Sign in to continue</Link></Problem>}
      <Problem>{failure}</Problem>
      {!signedIn && <p className="text-[13px] text-[#546C68]">By continuing, you agree to our <Link href="/terms" className="font-semibold text-[#0B7268] underline">Terms</Link> and <Link href="/privacy" className="font-semibold text-[#0B7268] underline">Privacy Policy</Link>.</p>}
      <StepActions busy={busy}>{verified === phone && phone ? 'Continue' : 'Send code'}</StepActions>
    </form>
  );
}
