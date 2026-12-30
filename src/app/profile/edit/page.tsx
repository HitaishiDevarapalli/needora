'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import ItemPicture from '@/components/business/ItemPicture';
import ProfileSubpageShell from '@/components/tr/ProfileSubpageShell';
import { ALLOWED_STATES, validateFullName, type AllowedState } from '@/lib/trValidation';
import { patchTrSession } from '@/lib/trClientStore';
import { useLanguage, type SupportedLang } from '@/context/LanguageContext';
import { getStoredAutofill, saveAutofillDetails } from '@/lib/autofill';
import { invalidateClientSessionCache } from '@/lib/auth/clientSessionCache';

export default function ProfileEditPage() {
  const { setLanguage, t } = useLanguage();
  const [countryCode, setCountryCode] = useState('+91');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState('');
  const [photoNote, setPhotoNote] = useState('');
  const [city, setCity] = useState('');
  const [prefLang, setPrefLang] = useState<SupportedLang>('en');
  const [fullName, setFullName] = useState('');
  const [stateName, setStateName] = useState<AllowedState>('Andhra Pradesh');
  const [error, setError] = useState('');
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    fetch('/api/auth/profile', { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load profile.');
        const rawPhone = String(data.profile?.mobile_number || '').trim();
        if (rawPhone.startsWith('+')) {
          const digitsOnly = rawPhone.replace(/\D/g, '');
          if (rawPhone.startsWith('+971')) {
            setCountryCode('+971');
            setMobile(digitsOnly.slice(3));
          } else if (rawPhone.startsWith('+1') && digitsOnly.length === 11) {
            setCountryCode('+1');
            setMobile(digitsOnly.slice(1));
          } else if (rawPhone.startsWith('+44')) {
            setCountryCode('+44');
            setMobile(digitsOnly.slice(2));
          } else if (rawPhone.startsWith('+65')) {
            setCountryCode('+65');
            setMobile(digitsOnly.slice(2));
          } else {
            setCountryCode('+91');
            setMobile(digitsOnly.slice(-10));
          }
        } else {
          setMobile(rawPhone.replace(/\D/g, '').slice(-10));
        }
        setFullName(data.profile?.full_name || '');
        setEmail(data.profile?.email || '');
        setAvatar(data.profile?.avatar_url || '');
        setCity(data.profile?.city || '');
        const loadedLang = (data.profile?.preferred_language || 'en') as SupportedLang;
        setPrefLang(loadedLang);
        setStateName(data.profile?.state || 'Andhra Pradesh');
        saveAutofillDetails({
          name: data.profile?.full_name || undefined,
          phone: rawPhone || undefined,
          email: data.profile?.email || undefined,
          city: data.profile?.city || undefined,
        });
      })
      .catch(() => {
        const cached = getStoredAutofill();
        if (cached.name) setFullName((prev) => prev || cached.name || '');
        if (cached.email) setEmail((prev) => prev || cached.email || '');
        if (cached.city) setCity((prev) => prev || cached.city || '');
        setError('Unable to load profile.');
      });
  }, []);

  const err = validateFullName(fullName);

  /** The top bar shows the photo too, so it is told to look again. */
  const savePhoto = async (url: string) => {
    setPhotoNote('');
    const response = await fetch('/api/auth/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ avatarUrl: url }) });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.error || 'We couldn’t save your photo. Please try again.');
    setAvatar(url);
    setError('');
    setPhotoNote(url ? 'Photo saved.' : 'Photo removed.');
    invalidateClientSessionCache();
    window.dispatchEvent(new Event('needora_auth_update'));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (err) return;
    const cleanDigits = mobile.replace(/\D/g, '');
    const formattedPhone = cleanDigits ? `${countryCode}${cleanDigits}` : '';

    try {
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          state: stateName,
          mobile: formattedPhone,
          city,
          preferredLanguage: prefLang,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to save profile.');
      patchTrSession({
        fullName: fullName.trim(),
        mobile: cleanDigits,
        state: stateName,
        preferredLanguage: prefLang,
        isProfileCompleted: true,
      });
      saveAutofillDetails({
        name: fullName.trim(),
        phone: formattedPhone || cleanDigits,
        email: email.trim() || undefined,
        city: city.trim() || undefined,
      });
      invalidateClientSessionCache();
      setLanguage(prefLang);
      setSavedBanner(true);
      setError('');
      setTimeout(() => setSavedBanner(false), 3000);
    } catch (saveErr) {
      setError(saveErr instanceof Error ? saveErr.message : 'Unable to save profile.');
    }
  };

  return (
    <ProfileSubpageShell
      error={error}
      title={t('profile.editTitle', 'Edit Profile')}
      subtitle={t('profile.editSubtitle')}
    >
      <form onSubmit={handleSave} className="max-w-lg space-y-4">
        <div className="flex items-center gap-4">
          <ItemPicture person large url={avatar} name="" onPicture={savePhoto} onProblem={setError} />
          <div>
            <p className="font-semibold">Profile photo (optional)</p>
            <p className="text-[15px] text-[#546C68]">Tap the circle to choose a photo. It saves straight away.</p>
            {avatar && <button type="button" onClick={() => void savePhoto('').catch((problem: Error) => setError(problem.message))} className="min-h-10 font-semibold text-[#B42318] underline">Remove photo</button>}
            {photoNote && <p role="status" className="font-semibold text-[#095A54]">{photoNote}</p>}
          </div>
        </div>

        <label className="block text-xs font-bold uppercase text-slate-500">
          {t('profile.email', 'Account Email')}
          <input readOnly value={email} className="mt-1.5 block w-full rounded-xl border bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-600" />
        </label>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-500">
            {t('profile.mobile', 'Mobile Number')}
          </label>
          <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-navy-900">
            <select
              aria-label="Country code"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="border-r border-slate-200 bg-slate-50 px-2.5 py-2.5 text-xs font-bold text-navy-900 rounded-l-xl outline-none"
            >
              <option value="+91">+91</option>
              <option value="+1">+1</option>
              <option value="+44">+44</option>
              <option value="+971">+971</option>
              <option value="+65">+65</option>
            </select>
            <input
              type="tel"
              inputMode="numeric"
              value={mobile}
              onChange={(event) => setMobile(event.target.value.replace(/\D/g, '').slice(0, 15))}
              placeholder="Enter mobile number (e.g. 8977520059)"
              className="w-full rounded-r-xl px-3.5 py-2.5 text-sm font-semibold text-navy-900 outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-500">
            {t('profile.fullName', 'Full Name')}
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 outline-none focus:border-navy-900"
          />
          {err && (
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-blue-600">
              <AlertCircle className="h-3.5 w-3.5" /> {err}
            </p>
          )}
        </div>

        <label className="block text-xs font-bold uppercase text-slate-500">
          {t('profile.city', 'City (optional)')}
          <input
            value={city}
            onChange={(event) => setCity(event.target.value)}
            className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900"
          />
        </label>

        <div>
          <label className="block text-xs font-bold uppercase text-slate-500">
            {t('profile.state', 'State')}
          </label>
          <select
            value={stateName}
            onChange={(e) => setStateName(e.target.value as AllowedState)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900"
          >
            {ALLOWED_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <label className="block text-xs font-bold uppercase text-slate-500">
          {t('profile.language', 'Preferred Language')}
          <select
            value={prefLang}
            onChange={(event) => setPrefLang(event.target.value as SupportedLang)}
            className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900"
          >
            <option value="en">English</option>
            <option value="te">Telugu (తెలుగు)</option>
            <option value="hi">Hindi (हिंदी)</option>
          </select>
        </label>

        {savedBanner && (
          <p className="flex items-center gap-1.5 rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-xs font-bold text-blue-700">
            <CheckCircle2 className="h-4 w-4" /> {t('profile.saved', 'Profile details saved cleanly.')}
          </p>
        )}

        <button
          type="submit"
          disabled={Boolean(err)}
          className="premium-button disabled:opacity-45 cursor-pointer"
        >
          {t('profile.save', 'Save Changes')}
        </button>
      </form>
    </ProfileSubpageShell>
  );
}
