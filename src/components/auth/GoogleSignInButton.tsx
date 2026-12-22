'use client';
import { useState } from 'react';
export default function GoogleSignInButton({ admin = false }: { admin?: boolean }) {
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const start = async () => {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const next = new URL(window.location.href).searchParams.get('next');
      const response = await fetch('/api/auth/google',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'start',admin,next})});
      const result = await response.json();
      if (!response.ok || !result.url) throw new Error(result.error || 'Unable to start Google sign-in.');
      sessionStorage.setItem('needora_google_pending', admin ? 'admin' : 'user');
      window.location.assign(result.url);
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to start Google sign-in.'); setBusy(false); }
  };
  return <div className="google-sign-in"><button type="button" onClick={() => void start()} disabled={busy} className="google-sign-in-button"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24"><path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2.2H12v4.2h5.5a4.7 4.7 0 0 1-2 3.1V20h3.2c1.9-1.8 3.1-4.5 3.1-7.8Z"/><path fill="#345BA8" d="M12 22c2.7 0 5-.9 6.7-2.4l-3.2-2.5c-.9.6-2 1-3.5 1-2.6 0-4.9-1.8-5.7-4.2H3v2.7A10 10 0 0 0 12 22Z"/><path fill="#0557FB" d="M6.3 13.9a6 6 0 0 1 0-3.8V7.4H3a10 10 0 0 0 0 9.2l3.3-2.7Z"/><path fill="#3571EA" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A9.6 9.6 0 0 0 12 2a10 10 0 0 0-9 5.4l3.3 2.7A6 6 0 0 1 12 5.9Z"/></svg>{busy?'Opening Google…':'Continue with Google'}</button>{error&&<p role="alert" className="auth-alert error">{error}</p>}</div>;
}
