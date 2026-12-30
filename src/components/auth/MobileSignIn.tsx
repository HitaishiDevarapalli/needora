'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { ConfirmBox, PhoneField, Problem } from '@/components/register/RegisterKit';
import VerifyMobile, { otpRequest } from '@/components/register/VerifyMobile';
import { isMobile } from '@/lib/phone';

/** One mobile number, one code. New numbers get an account on the way in. */
export default function MobileSignIn({ loginBoard, onSignedIn, onUseEmail }: { loginBoard?: string; onSignedIn: (data: any) => void; onUseEmail: () => void }) {
  const [phone, setPhone] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!isMobile(phone)) return setProblem('Enter a real 10-digit mobile number.');
    setBusy(true);
    setProblem('');
    try {
      await otpRequest({ action: 'send', phone });
      setSent(true);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'We couldn’t send the code.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h1 className="auth-mobile-title text-[26px] font-bold leading-tight text-[#0C2422]">{sent ? 'Enter your code' : 'Continue with your mobile number'}</h1>
        {!sent && <p className="mt-2 text-[15px] text-[#546C68]">We’ll text you a code. New here? This creates your account.</p>}
      </div>
      {sent ? (
        <VerifyMobile phone={phone} purpose="login" loginBoard={loginBoard} onVerified={onSignedIn} onChangeNumber={() => setSent(false)} />
      ) : (
        <form onSubmit={send} className="space-y-5">
          <PhoneField value={phone} onChange={(digits) => { setProblem(''); setPhone(digits); }} autoFocus />
          <ConfirmBox checked={agreed} onChange={setAgreed}>
            I agree to the <Link href="/privacy" className="font-semibold underline">Privacy Policy</Link> and <Link href="/terms" className="font-semibold underline">Terms</Link>, and to Needora using my details to run my account.
          </ConfirmBox>
          <Problem>{problem}</Problem>
          <button type="submit" disabled={busy} className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B7268] px-6 text-[16px] font-bold text-white hover:bg-[#095A54]">
            {busy && <Loader2 className="h-[18px] w-[18px] animate-spin" />} Send code
          </button>
        </form>
      )}
      <button type="button" onClick={onUseEmail} className="block min-h-11 w-full text-center text-[15px] font-semibold text-[#0B7268] hover:underline">Use email and password instead</button>
    </div>
  );
}
