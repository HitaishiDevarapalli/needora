'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Store,
  User,
  Wrench,
  AlertCircle,
  CheckCircle2,
  Smartphone,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import NeedoraLogo from '@/components/NeedoraLogo';
import { setCurrentUser } from '@/lib/storage';
import { setTrSession } from '@/lib/trClientStore';
import { startGoogleOAuthLogin } from '@/lib/auth/clientAuth';

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<'customer' | 'merchant' | 'provider' | 'admin'>('customer');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!identifier.trim() || !password.trim()) {
      setError('Please enter your email or mobile number and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: identifier.includes('@') ? identifier.trim() : `${identifier.trim()}@phone.needora.in`,
          password: password.trim(),
          rememberMe,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Invalid credentials.');
      }

      const resolvedRole =
        role === 'provider'
          ? 'merchant'
          : (data.user?.role === 'administrator' ? 'admin' : role);

      const userObj = {
        id: data.user?.id || `USR-${Date.now()}`,
        name: data.user?.name || identifier.split('@')[0] || 'Needora User',
        email: data.user?.email || identifier.trim(),
        phone: data.user?.phone || (identifier.includes('@') ? '9848011223' : identifier.trim()),
        role: resolvedRole as 'customer' | 'merchant' | 'admin',
        following: [],
        savedBusinesses: [],
        savedPosts: [],
        createdAt: new Date().toISOString(),
      };

      setCurrentUser(userObj);
      setTrSession({
        id: userObj.id,
        mobile: userObj.phone || '9848011223',
        fullName: userObj.name,
        state: 'Andhra Pradesh',
        preferredLanguage: 'en',
        isProfileCompleted: true,
        isActive: true,
        isDeleted: false,
        merchantRole: data.user?.role === 'service_provider' || data.user?.role === 'service_partner'
          ? 'service_provider'
          : data.user?.role === 'retailer_partner'
            ? 'retailer'
            : 'none',
        merchantStatus: data.user?.role === 'retailer_partner' || data.user?.role === 'service_provider' ? 'approved' : 'none',
        mfaEnabled: false,
        mfaVerified: false,
      });

      setSuccess('Authenticated! Redirecting to your Needora workspace…');
      setTimeout(() => {
        router.push(data.redirectTo || '/customer');
      }, 450);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FC] flex flex-col font-sans">
      <Header />

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-4xl grid md:grid-cols-5 rounded-3xl border border-[#E8EAF0] bg-white shadow-xl overflow-hidden">
          {/* Left Navy Brand Column */}
          <div className="md:col-span-2 bg-[#101A43] text-white p-8 flex flex-col justify-between">
            <div>
              <NeedoraLogo variant="dark" size="lg" />
              <h2 className="mt-6 font-display text-2xl font-extrabold leading-tight">
                Discover Your City. Shop Local. Live Better.
              </h2>
              <p className="mt-3 text-xs text-slate-300 leading-relaxed">
                One verified Needora account connects customers, retailers, service technicians, and administrators seamlessly.
              </p>
            </div>
            <div className="mt-8 space-y-2.5 text-xs text-slate-200 border-t border-white/10 pt-5">
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#FF681E]" /> Verified shops &amp; real-time reels
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#FF681E]" /> Protected sessions &amp; 2FA support
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#FF681E]" /> Phone OTP &amp; Password sign-in
              </p>
            </div>
          </div>

          {/* Right Form Column */}
          <div className="md:col-span-3 p-7 md:p-9">
            <h1 className="font-display text-2xl font-extrabold text-[#101A43]">Sign In to Needora</h1>
            <p className="mt-1 text-xs text-[#70778A]">Select your portal role or continue with mobile OTP.</p>

            {/* Role Selector */}
            <div className="mt-4 grid grid-cols-4 gap-1.5 rounded-xl bg-[#F7F8FC] p-1 border border-[#E8EAF0]">
              {[
                { key: 'customer', label: 'Customer', icon: User },
                { key: 'merchant', label: 'Retailer', icon: Store },
                { key: 'provider', label: 'Service', icon: Wrench },
                { key: 'admin', label: 'Admin', icon: ShieldCheck },
              ].map((r) => {
                const Icon = r.icon;
                const active = role === r.key;
                return (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => setRole(r.key as typeof role)}
                    className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold transition ${
                      active ? 'bg-[#101A43] text-white shadow-sm' : 'text-[#70778A] hover:text-[#101A43]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{r.label}</span>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-[#70778A]">
                  Email Address or Mobile Number
                </label>
                <div className="mt-1 flex items-center rounded-xl border border-[#E8EAF0] px-3.5 py-2.5 focus-within:border-[#101A43]">
                  <Mail className="mr-2.5 h-4 w-4 text-[#FF681E]" />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="you@example.com or 9848011223"
                    className="w-full text-sm text-[#151B35] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#70778A]">Password</label>
                <div className="mt-1 flex items-center rounded-xl border border-[#E8EAF0] px-3.5 py-2.5 focus-within:border-[#101A43]">
                  <Lock className="mr-2.5 h-4 w-4 text-[#FF681E]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full text-sm text-[#151B35] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="ml-2 text-[#70778A] hover:text-[#101A43]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex items-center gap-2 text-[#70778A] font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-[#E8EAF0] accent-[#101A43]"
                  />
                  Remember me
                </label>
                <Link href="/auth/forgot-password" className="font-bold text-[#FF681E] hover:underline">
                  Forgot password?
                </Link>
              </div>

              {error && (
                <p className="flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" /> {error}
                </p>
              )}
              {success && (
                <p className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-[#16865C]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" /> {success}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF681E] hover:bg-[#F15A16] px-5 py-3 text-sm font-bold text-white shadow-sm transition disabled:opacity-50"
              >
                <span>{loading ? 'Signing In…' : 'Sign In'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                href="/auth/login"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E8EAF0] bg-[#F7F8FC] px-3 py-2.5 text-xs font-bold text-[#101A43] hover:bg-[#F0EEFF]"
              >
                <Smartphone className="h-3.5 w-3.5 text-[#FF681E]" /> Mobile OTP Login
              </Link>
              <button
                type="button"
                onClick={async () => {
                  setError('');
                  const portalMap =
                    role === 'admin'
                      ? 'admin'
                      : role === 'provider'
                        ? 'service_provider'
                        : role === 'merchant'
                          ? 'retailer_partner'
                          : 'customer';
                  const res = await startGoogleOAuthLogin(portalMap);
                  if (!res.started && res.error) setError(res.error);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E8EAF0] bg-white px-3 py-2.5 text-xs font-bold text-[#151B35] hover:bg-[#F7F8FC] cursor-pointer"
              >
                Continue with Google
              </button>
            </div>

            <p className="mt-5 text-center text-xs text-[#70778A]">
              New to Needora?{' '}
              <Link href="/signup" className="font-bold text-[#101A43] hover:underline">
                Create Account
              </Link>{' '}
              · By continuing you agree to{' '}
              <Link href="/terms" className="underline">
                Terms
              </Link>{' '}
              &amp;{' '}
              <Link href="/privacy" className="underline">
                Privacy
              </Link>
              .
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
