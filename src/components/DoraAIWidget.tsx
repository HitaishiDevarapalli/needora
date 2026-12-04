'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Sparkles,
  X,
  Send,
  Mic,
  Plus,
  Clock,
  Trash2,
  MessageCircle,
  MapPin,
  ArrowUpRight,
} from 'lucide-react';
import { getStoredCity } from '@/lib/preferences';

interface DoraRecommendation {
  id: string;
  type: 'shop' | 'product' | 'service';
  title: string;
  subtitle: string;
  city: string;
  state: 'Telangana' | 'Andhra Pradesh';
  priceLabel: string;
  whatsappPhone: string;
  href: string;
}

interface DoraMessage {
  id: string;
  sender: 'customer' | 'dora_ai';
  text: string;
  recommendations?: DoraRecommendation[];
}

interface DoraConversation {
  id: string;
  title: string;
  is_deleted: boolean;
  deleted_at: string | null;
  updated_at: string;
  messages: DoraMessage[];
}

const HISTORY_STORAGE_KEY = 'needora_dora_conversations_v35';

function makeWelcomeMessage(lang: 'en' | 'te' | 'hi'): DoraMessage {
  const text =
    lang === 'te'
      ? 'నమస్కారం! నేను Dora AI. తెలంగాణ మరియు ఆంధ్రప్రదేశ్‌లో సమీపంలోని దుకాణాలు, ఉత్పత్తులు లేదా సర్వీస్ టెక్నీషియన్లను కనుగొనడంలో సహాయపడతాను.'
      : lang === 'hi'
        ? 'नमस्ते! मैं Dora AI हूँ। मैं आपको तेलंगाना और आंध्र प्रदेश में नजदीकी दुकानें, उत्पाद या सर्विस पार्टनर खोजने में मदद कर सकती हूँ।'
        : 'Hi! I am Dora AI. Ask me to find verified shops, products, or technicians across Telangana & Andhra Pradesh (₹0 platform fee).';
  return { id: `welcome-${Date.now()}`, sender: 'dora_ai', text };
}

export default function DoraAIWidget() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState<'en' | 'te' | 'hi'>('en');
  const [isListening, setIsListening] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [conversations, setConversations] = useState<DoraConversation[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DoraConversation[];
        const activeList = parsed.filter((c) => !c.is_deleted);
        if (activeList.length > 0) {
          setConversations(parsed);
          setActiveId(activeList[0].id);
          return;
        }
      }
    } catch {
      // Ignore parse failures
    }
    const fresh: DoraConversation = {
      id: `conv-${Date.now()}`,
      title: 'New Conversation',
      is_deleted: false,
      deleted_at: null,
      updated_at: new Date().toISOString(),
      messages: [makeWelcomeMessage('en')],
    };
    setConversations([fresh]);
    setActiveId(fresh.id);
  }, []);

  useEffect(() => {
    if (conversations.length > 0) {
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(conversations));
      } catch {
        // Ignore storage errors
      }
    }
  }, [conversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [isOpen, conversations, activeId, isLoading]);

  useEffect(() => {
    const handleOpenDora = (e: Event) => {
      const detail = (e as CustomEvent<{ query?: string }>).detail;
      setIsOpen(true);
      if (detail?.query) {
        setInput(detail.query);
      }
    };
    window.addEventListener('needora_open_dora', handleOpenDora);
    if (typeof window !== 'undefined' && window.location.search.includes('openDora=1')) {
      setIsOpen(true);
    }
    return () => window.removeEventListener('needora_open_dora', handleOpenDora);
  }, []);

  if (pathname === '/dora') return null;

  const activeConv =
    conversations.find((c) => c.id === activeId && !c.is_deleted) ||
    conversations.find((c) => !c.is_deleted);

  const visibleHistory = conversations.filter((c) => !c.is_deleted && c.deleted_at === null);

  const handleNewChat = () => {
    const newConv: DoraConversation = {
      id: `conv-${Date.now()}`,
      title: 'New Conversation',
      is_deleted: false,
      deleted_at: null,
      updated_at: new Date().toISOString(),
      messages: [makeWelcomeMessage(language)],
    };
    setConversations((prev) => [newConv, ...prev]);
    setActiveId(newConv.id);
    setShowHistory(false);
  };

  // Soft-delete conversation matching TR Section 5.6 (is_deleted = true, deleted_at = now())
  const handleSoftDelete = (convId: string) => {
    const deletedAt = new Date().toISOString();
    setConversations((prev) => {
      const updated = prev.map((c) =>
        c.id === convId ? { ...c, is_deleted: true, deleted_at: deletedAt } : c
      );
      const remaining = updated.filter((c) => !c.is_deleted);
      if (convId === activeId) {
        if (remaining.length > 0) {
          setActiveId(remaining[0].id);
        } else {
          const fallback: DoraConversation = {
            id: `conv-${Date.now()}`,
            title: 'New Conversation',
            is_deleted: false,
            deleted_at: null,
            updated_at: new Date().toISOString(),
            messages: [makeWelcomeMessage(language)],
          };
          setActiveId(fallback.id);
          return [fallback, ...updated];
        }
      }
      return updated;
    });
  };

  const sendMessage = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || isLoading || !activeConv) return;
    setInput('');
    setShowHistory(false);

    const customerMsg: DoraMessage = {
      id: `msg-u-${Date.now()}`,
      sender: 'customer',
      text,
    };

    const nextTitle =
      activeConv.title === 'New Conversation'
        ? text.slice(0, 42) + (text.length > 42 ? '…' : '')
        : activeConv.title;

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConv.id
          ? {
              ...c,
              title: nextTitle,
              updated_at: new Date().toISOString(),
              messages: [...c.messages, customerMsg],
            }
          : c
      )
    );

    setIsLoading(true);
    try {
      const res = await fetch('/api/dora/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          language,
          city: getStoredCity(),
        }),
      });
      const data = await res.json();
      const doraMsg: DoraMessage = {
        id: `msg-d-${Date.now()}`,
        sender: 'dora_ai',
        text: data.reply || data.error || 'Here are the nearest verified Needora listings.',
        recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id
            ? { ...c, updated_at: new Date().toISOString(), messages: [...c.messages, doraMsg] }
            : c
        )
      );
    } catch {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id
            ? {
                ...c,
                messages: [
                  ...c.messages,
                  {
                    id: `msg-err-${Date.now()}`,
                    sender: 'dora_ai',
                    text: 'Network hiccup while contacting Dora AI. Please browse /search or retry.',
                  },
                ],
              }
            : c
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleVoiceSearch = async () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        start: () => void;
        onresult: (ev: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        start: () => void;
        onresult: (ev: { results: { [k: number]: { [k: number]: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
      };
    };

    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (Rec) {
      const rec = new Rec();
      rec.lang = language === 'te' ? 'te-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
      rec.interimResults = false;
      setIsListening(true);
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        setIsListening(false);
        if (transcript) {
          sendMessage(transcript);
        }
      };
      rec.onerror = () => setIsListening(false);
      rec.onend = () => setIsListening(false);
      rec.start();
      return;
    }

    // Fallback check against server Whisper endpoint capability
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        setIsListening(true);
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        const chunks: Blob[] = [];
        recorder.ondataavailable = (e) => chunks.push(e.data);
        recorder.onstop = async () => {
          stream.getTracks().forEach((t) => t.stop());
          setIsListening(false);
          const blob = new Blob(chunks, { type: 'audio/webm' });
          const fd = new FormData();
          fd.append('audio', blob, 'voice.webm');
          const r = await fetch('/api/voice/transcribe', { method: 'POST', body: fd });
          const d = await r.json();
          if (d.transcript) sendMessage(d.transcript);
        };
        recorder.start();
        setTimeout(() => recorder.stop(), 4000);
      } catch {
        setIsListening(false);
      }
    }
  };

  return (
    <>
      {/* Persistent Bottom-Right Floating Pill (TR Section 5.1, z-50) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Ask Dora AI"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-navy-900 px-5 py-3 text-sm font-semibold text-white shadow-xl ring-1 ring-white/15 transition-all hover:scale-[1.03] hover:bg-navy-800"
        >
          <Sparkles className="h-4 w-4 text-brand-400" />
          <span>✨ Ask Dora</span>
        </button>
      )}

      {/* Slide-Over Drawer: 420px Desktop, 100% Mobile */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[2px]">
          <aside className="flex h-full w-full sm:w-[420px] flex-col bg-white shadow-2xl border-l border-slate-200">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-navy-900 px-4 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500 text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold leading-tight">Dora AI Assistant</p>
                  <p className="text-[11px] text-slate-300">Telangana &amp; Andhra Pradesh · Zero Fee</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleNewChat}
                  title="New Chat"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowHistory((v) => !v)}
                  title="Chat History"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition ${
                    showHistory ? 'bg-brand-500 text-white' : 'bg-white/10 hover:bg-white/20'
                  }`}
                >
                  <Clock className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close Dora Drawer"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Language Selector Row */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs">
              <span className="font-medium text-slate-500">Voice &amp; Chat Language:</span>
              <div className="flex items-center gap-1">
                {(['en', 'te', 'hi'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLanguage(code)}
                    className={`rounded-md px-2.5 py-1 font-semibold transition ${
                      language === code
                        ? 'bg-navy-900 text-white'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {code === 'en' ? 'English' : code === 'te' ? 'తెలుగు' : 'हिंदी'}
                  </button>
                ))}
              </div>
            </div>

            {/* History Panel OR Active Chat Messages */}
            {showHistory ? (
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Saved Conversations ({visibleHistory.length})
                </p>
                {visibleHistory.map((conv) => (
                  <div
                    key={conv.id}
                    className={`flex items-center justify-between rounded-xl border p-3 transition ${
                      conv.id === activeConv?.id
                        ? 'border-brand-500 bg-orange-50/40'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveId(conv.id);
                        setShowHistory(false);
                      }}
                      className="flex-1 text-left"
                    >
                      <p className="text-sm font-semibold text-navy-900 line-clamp-1">{conv.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {conv.messages.length} turns · {new Date(conv.updated_at).toLocaleDateString()}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSoftDelete(conv.id)}
                      title="Delete Conversation"
                      className="ml-2 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {(activeConv?.messages || []).map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${msg.sender === 'customer' ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        msg.sender === 'customer'
                          ? 'bg-navy-900 text-white rounded-br-sm'
                          : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                      }`}
                    >
                      {msg.text}
                    </div>

                    {msg.recommendations && msg.recommendations.length > 0 && (
                      <div className="mt-2.5 w-full space-y-2">
                        {msg.recommendations.map((card) => (
                          <div
                            key={card.id}
                            className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-navy-900">
                                  {card.type}
                                </span>
                                <h4 className="mt-1 text-sm font-bold text-navy-900">{card.title}</h4>
                                <p className="text-xs text-slate-500">{card.subtitle}</p>
                              </div>
                            </div>
                            <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-brand-500" />
                                {card.city}, {card.state}
                              </span>
                              <span className="font-semibold text-emerald-700">{card.priceLabel}</span>
                            </div>
                            <div className="mt-2.5 flex items-center gap-2">
                              <a
                                href={`https://wa.me/${card.whatsappPhone}?text=${encodeURIComponent(
                                  `Hi ${card.title}, I found you on Needora AI and would like to enquire.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                WhatsApp
                              </a>
                              <Link
                                href={card.href}
                                onClick={() => setIsOpen(false)}
                                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                              >
                                Open <ArrowUpRight className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {isLoading && (
                  <div className="inline-flex items-center gap-2 rounded-2xl bg-slate-100 px-3.5 py-2 text-xs text-slate-500">
                    <span className="h-2 w-2 rounded-full bg-brand-500 animate-ping" />
                    Dora is extracting local intent…
                  </div>
                )}
                <div ref={bottomRef} />
              </div>
            )}

            {/* Quick Prompts + Composer */}
            <div className="border-t border-slate-200 bg-white p-3 space-y-2">
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {['Split AC gas refill', 'Daikin AC Vijayawada', 'Emergency plumber'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => sendMessage(chip)}
                    className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-700 hover:border-brand-400 hover:text-navy-900"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  onClick={handleVoiceSearch}
                  title="Voice Query (Web Speech / Whisper)"
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                    isListening
                      ? 'border-red-500 bg-red-50 text-red-600 animate-pulse'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Mic className="h-4 w-4" />
                </button>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    isListening ? 'Listening… speak now' : 'Ask Dora in EN, తెలుగు or हिंदी…'
                  }
                  className="h-10 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-navy-900"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white hover:bg-brand-600 disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
