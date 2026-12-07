"use client";
import { useEffect } from 'react';
export default function AuthLinkHandler() {
 useEffect(() => {
  const url = new URL(window.location.href);
  if (url.pathname === '/auth/callback') return;
  const hash = new URLSearchParams(url.hash.slice(1));
  const authPage = url.pathname === '/' || url.pathname.startsWith('/auth/');
  const incoming = hash.has('access_token') || hash.has('refresh_token') || hash.has('error_description') || (authPage && (url.searchParams.has('code') || url.searchParams.has('token_hash') || url.searchParams.has('error_description')));
  if (!incoming) return;
  if (url.pathname === '/auth/reset-password') { url.searchParams.set('next','/auth/reset-password'); url.searchParams.set('flow','recovery'); }
  window.location.replace('/auth/callback' + url.search + url.hash);
 }, []);
 return null;
}
