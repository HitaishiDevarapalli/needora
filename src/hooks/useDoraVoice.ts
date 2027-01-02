'use client';

import { useEffect, useRef, useState } from 'react';
import { DORA_LOCALE, DORA_TEXT, type DoraLanguage } from '@/lib/dora-i18n';

type Recognition = {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: { [n: number]: { [n: number]: { transcript: string } } } }) => void) | null;
  onerror: ((e?: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function useDoraVoice(language: DoraLanguage) {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState('');
  const cancelled = useRef(false);
  const recognition = useRef<Recognition | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const loadVoices = () => {
      voicesRef.current = window.speechSynthesis.getVoices();
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
    };
  }, []);

  const stopSpeaking = () => {
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  };

  const stopListening = () => {
    cancelled.current = true;
    try {
      recognition.current?.stop();
    } catch {
      // Ignore already stopped
    }
    if (recorder.current?.state === 'recording') recorder.current.stop();
    stream.current?.getTracks().forEach((t) => t.stop());
    if (timer.current) clearTimeout(timer.current);
    setListening(false);
  };

  /** Ends the recording and uses what was said. */
  const finish = () => {
    try { recognition.current?.stop(); } catch { /* Already stopped. */ }
    if (recorder.current?.state === 'recording') recorder.current.stop();
    if (timer.current) clearTimeout(timer.current);
  };

  useEffect(() => {
    return () => {
      cancelled.current = true;
      try {
        recognition.current?.stop();
      } catch {
        // Ignore
      }
      if (recorder.current?.state === 'recording') recorder.current.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
      if (timer.current) clearTimeout(timer.current);
      window.speechSynthesis?.cancel();
    };
  }, [language]);

  const speak = (text: string) => {
    setError('');
    if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
      setError(DORA_TEXT[language].speechError);
      return;
    }
    window.speechSynthesis.cancel();
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();

    const utterance = new SpeechSynthesisUtterance(text);
    const targetLocale = DORA_LOCALE[language];
    utterance.lang = targetLocale;

    const voices = voicesRef.current.length ? voicesRef.current : window.speechSynthesis.getVoices();
    const matched =
      voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(language)) ||
      voices.find((v) => v.lang.toLowerCase() === 'en-in');

    if (matched) utterance.voice = matched;
    utterance.rate = 0.98;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = (e) => {
      setSpeaking(false);
      if (!['interrupted', 'canceled'].includes(e.error)) {
        setError(DORA_TEXT[language].speechError);
      }
    };
    window.speechSynthesis.speak(utterance);
  };

  const startMediaRecorder = async (onText: (value: string) => void) => {
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        throw new Error('Microphone unavailable');
      }
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      const media = new MediaRecorder(stream.current);
      recorder.current = media;
      const chunks: Blob[] = [];
      media.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      media.onstop = async () => {
        setListening(false);
        stream.current?.getTracks().forEach((t) => t.stop());
        if (cancelled.current) return;
        try {
          const blob = new Blob(chunks, { type: media.mimeType || 'audio/webm' });
          if (!blob.size) throw new Error('Empty recording');
          const body = new FormData();
          body.append('audio', blob, 'dora-voice.webm');
          body.append('language', language);
          const response = await fetch('/api/voice/transcribe', { method: 'POST', body });
          const data = await response.json();
          if (!response.ok || !data.transcript) throw new Error('Transcription unavailable');
          onText(data.transcript);
        } catch {
          setError(DORA_TEXT[language].voiceError);
        }
      };
      media.start();
      setListening(true);
      timer.current = setTimeout(() => {
        if (media.state === 'recording') media.stop();
      }, 20000);
    } catch {
      stream.current?.getTracks().forEach((t) => t.stop());
      setListening(false);
      setError(DORA_TEXT[language].voiceError);
    }
  };

  const listen = async (onText: (value: string) => void) => {
    if (listening) {
      stopListening();
      return;
    }
    cancelled.current = false;
    setError('');
    stopSpeaking();

    const browser = window as unknown as {
      SpeechRecognition?: new () => Recognition;
      webkitSpeechRecognition?: new () => Recognition;
    };
    const Native = browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (Native) {
      try {
        const rec = new Native();
        recognition.current = rec;
        rec.lang = DORA_LOCALE[language];
        rec.interimResults = false;
        rec.onresult = (e) => {
          if (cancelled.current) return;
          const value = e.results?.[0]?.[0]?.transcript;
          setListening(false);
          if (value) onText(value);
        };
        rec.onerror = (ev) => {
          const errCode = ev?.error || '';
          if (['language-not-supported', 'service-not-allowed', 'network'].includes(errCode)) {
            setListening(false);
            void startMediaRecorder(onText);
            return;
          }
          setListening(false);
          setError(DORA_TEXT[language].voiceError);
        };
        rec.onend = () => setListening(false);
        rec.start();
        setListening(true);
        return;
      } catch {
        // Fall through to MediaRecorder + Whisper
      }
    }
    await startMediaRecorder(onText);
  };

  return { listening, speaking, error, speak, listen, stopSpeaking, stopListening, finish };
}
