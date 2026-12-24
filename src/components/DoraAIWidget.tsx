'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Send,
  Mic,
  Plus,
  Clock,
  Trash2,
  MessageCircle,
  MapPin,
  ArrowUpRight,
  Globe,
} from 'lucide-react';
import { Modal } from './ui/Controls';
import { getStoredCity } from '@/lib/preferences';
import DoraAvatar from './DoraAvatar';

type DoraRecommendation = {
  id: string;
  type: 'shop' | 'product' | 'service';
  title: string;
  subtitle: string;
  city: string;
  state: string;
  priceLabel: string;
  whatsappPhone: string;
  href: string;
};

interface DoraMessage {
  id: string;
  sender: 'customer' | 'dora_ai';
  text: string;
  recommendations?: DoraRecommendation[];
}

interface DoraConversation {
  serverId?: string;
  id: string;
  title: string;
  is_deleted: boolean;
  deleted_at: string | null;
  updated_at: string;
  messages: DoraMessage[];
}

const HISTORY_STORAGE_KEY = 'needora_dora_conversations_v35';

function isNonCustomerRoute(path: string | null): boolean {
  if (!path) return false;
  const blocked = [
    '/retailer',
    '/service-partner',
    '/admin',
    '/partner/retailer',
    '/partner/service',
    '/dora',
    '/auth/',
    '/login',
    '/signup',
  ];
  return blocked.some((prefix) => path === prefix || path.startsWith(prefix));
}

function makeWelcomeMessage(lang: 'en' | 'te' | 'hi'): DoraMessage {
  const text =
    lang === 'te'
      ? 'నమస్కారం! నేను Dora AI. నిడమానూరు, విజయవాడ మరియు రామవరప్పాడు పరిసరాల్లోని దుకాణాలు, ఉత్పత్తులు లేదా సర్వీస్ టెక్నీషియన్లను కనుగొనడంలో సహాయపడతాను.'
      : lang === 'hi'
        ? 'नमस्ते! मैं Dora AI हूँ। मैं आपको निदमानूरु, विजयवाड़ा और रामावरप्पाडु क्षेत्रों में नजदीकी दुकानें, उत्पाद या सर्विस पार्टनर खोजने में मदद कर सकती हूँ।'
        : 'Hi, I’m Dora. What can I help you find nearby? Try a product, a budget or a service in your area.';
  return { id: `welcome-${Date.now()}`, sender: 'dora_ai', text };
}

export default function DoraAIWidget() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState<'en' | 'te' | 'hi'>('en');
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [conversations, setConversations] = useState<DoraConversation[]>([]);
  const [accountId, setAccountId] = useState<string | null | undefined>(undefined);
  const [historyError, setHistoryError] = useState('');
  const [activeId, setActiveId] = useState<string>('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const hiddenWidget = isNonCustomerRoute(pathname);

  useEffect(() => {
    if (hiddenWidget) return;
    let active = true;
    const fresh = () => {
      const conversation: DoraConversation = {
        id: 'conv-' + Date.now(),
        title: 'New Conversation',
        is_deleted: false,
        deleted_at: null,
        updated_at: new Date().toISOString(),
        messages: [makeWelcomeMessage('en')],
      };
      setConversations([conversation]);
      setActiveId(conversation.id);
    };
    const load = async () => {
      try {
        const response = await fetch('/api/auth/session', { cache: 'no-store' });
        if (!response.ok) throw new Error('Session unavailable.');
        const identity = await response.json();
        if (!active) return;
        const id = identity.authenticated ? identity.session.userId : null;
        setAccountId(id);
        setHistoryError('');
        if (id) {
          const saved = await fetch('/api/dora/conversations', { cache: 'no-store' });
          const body = await saved.json();
          if (!saved.ok) throw new Error(body.error);
          if (!active) return;
          if (body.conversations.length) {
            setConversations(body.conversations);
            setActiveId(body.conversations[0].id);
          } else fresh();
        } else {
          const cached = JSON.parse(
            localStorage.getItem(HISTORY_STORAGE_KEY) || '[]'
          ) as DoraConversation[];
          if (cached.length) {
            setConversations(cached);
            setActiveId(cached.find((row) => !row.is_deleted)?.id || '');
          } else fresh();
        }
      } catch {
        if (active) {
          fresh();
          setHistoryError('Saved history could not be loaded. You can still search.');
        }
      }
    };
    void load();
    window.addEventListener('needora_auth_update', load);
    return () => {
      active = false;
      window.removeEventListener('needora_auth_update', load);
    };
  }, [hiddenWidget]);

  useEffect(() => {
    if (accountId === null && conversations.length) {
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(conversations.slice(0, 20)));
      } catch {
        // ignore quota errors
      }
    }
  }, [conversations, accountId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [isOpen, conversations, activeId, isLoading]);

  const voiceSearchRef = useRef<() => Promise<void>>(async () => {});
  const sendMessageRef = useRef<(overrideText?: string) => Promise<void>>(async () => {});

  useEffect(() => {
    const handleOpenDora = (e: Event) => {
      if (hiddenWidget) return;
      const detail = (e as CustomEvent<{ query?: string; voice?: boolean }>).detail;
      setIsOpen(true);
      setShowHistory(false);
      if (detail?.voice) void voiceSearchRef.current();
      if (detail?.query) {
        setInput(detail.query);
      }
    };
    window.addEventListener('needora_open_dora', handleOpenDora);
    if (
      !hiddenWidget &&
      typeof window !== 'undefined' &&
      window.location.search.includes('openDora=1')
    ) {
      setIsOpen(true);
    }
    return () => window.removeEventListener('needora_open_dora', handleOpenDora);
  }, [hiddenWidget]);

  if (hiddenWidget) return null;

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

  const handleSoftDelete = async (convId: string) => {
    if (!window.confirm('Delete this conversation from your history?')) return;
    const conversation = conversations.find((row) => row.id === convId);
    if (conversation?.serverId) {
      try {
        const response = await fetch('/api/dora/conversations', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: conversation.serverId, deleted: true }),
        });
        const body = await response.json();
        if (!response.ok) throw new Error(body.error);
        setHistoryError('');
      } catch (error) {
        setHistoryError(error instanceof Error ? error.message : 'Unable to delete conversation.');
        return;
      }
    }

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
      id: `msg-u-${crypto.randomUUID()}`,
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
      const historyPayload = (activeConv.messages || [])
        .slice(-8)
        .map((m) => {
          const recSummary =
            m.recommendations && m.recommendations.length > 0
              ? '\n[Shown listings: ' +
                m.recommendations
                  .slice(0, 5)
                  .map((r) => `${r.title} (${r.priceLabel})`)
                  .join('; ') +
                ']'
              : '';
          return {
            role: m.sender === 'customer' ? ('user' as const) : ('assistant' as const),
            content: `${m.text}${recSummary}`.slice(0, 800),
          };
        });

      let coords: { latitude: number; longitude: number } | undefined;
      const isNearbyQuery = /\b(near\s*me|nearby|nearest|around\s*me|close\s*to\s*me|my\s*location|here)\b/i.test(text);
      if (isNearbyQuery && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        coords = await new Promise<{ latitude: number; longitude: number } | undefined>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
            () => resolve(undefined),
            { enableHighAccuracy: false, timeout: 4500, maximumAge: 120000 }
          );
        });
      }

      const requestPayload = {
        message: text,
        language,
        city: getStoredCity(),
        latitude: coords?.latitude,
        longitude: coords?.longitude,
        history: historyPayload,
      };
      let conversationId = accountId ? activeConv.serverId : undefined;
      let res = await fetch('/api/dora/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...requestPayload,
          conversationId,
        }),
      });
      let data = await res.json();
      if (res.status === 404 && conversationId) {
        conversationId = undefined;
        res = await fetch('/api/dora/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestPayload),
        });
        data = await res.json();
      }
      if (!res.ok) throw new Error(data.error || 'Dora AI could not process your message.');
      if (accountId && !data.conversationId) {
        setHistoryError('This reply could not be saved. Please retry later.');
        setConversations((prev) =>
          prev.map((c) => (c.id === activeConv.id ? { ...c, serverId: undefined } : c))
        );
      } else if (accountId) {
        setHistoryError('');
      }
      const doraMsg: DoraMessage = {
        id: `msg-d-${crypto.randomUUID()}`,
        sender: 'dora_ai',
        text: data.reply || data.error || 'Here are the nearest verified Needora listings.',
        recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id
            ? {
                ...c,
                serverId: data.conversationId || c.serverId,
                updated_at: new Date().toISOString(),
                messages: [...c.messages, doraMsg],
              }
            : c
        )
      );
    } catch (error) {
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
                    text: error instanceof Error
                      ? error.message
                      : 'Network hiccup while contacting Dora AI. Please browse /search or retry.',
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
          void sendMessageRef.current(transcript);
        }
      };
      rec.onerror = () => setIsListening(false);
      rec.onend = () => setIsListening(false);
      rec.start();
      return;
    }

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
          fd.append('language', language);
          const r = await fetch('/api/voice/transcribe', { method: 'POST', body: fd });
          const d = await r.json();
          if (d.transcript) void sendMessageRef.current(d.transcript);
        };
        recorder.start();
        setTimeout(() => recorder.stop(), 4000);
      } catch {
        setIsListening(false);
      }
    }
  };

  voiceSearchRef.current = handleVoiceSearch;
  sendMessageRef.current = sendMessage;

  return (
    <>
      {isOpen && (
        <Modal label="Dora AI" className="dora-chat" modal={false} onClose={()=>setIsOpen(false)}>
          <aside>
            <div className="dora-head">
              <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
                <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-white/10">
                  <DoraAvatar />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold leading-tight text-white">Dora AI</p>
                  <p className="truncate text-[10px] sm:text-[11px] text-[#BDCBE6]">
                    Local discovery assistant
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setLangMenuOpen((v) => !v)}
                    title="Voice & Chat Language"
                    aria-label="Choose Dora Language"
                    className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold transition cursor-pointer border ${
                      langMenuOpen
                        ? 'bg-[#0B7268] text-white border-[#93C5FD]'
                        : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                    }`}
                  >
                    <Globe className="h-3.5 w-3.5" />
                    <span className="uppercase">{language}</span>
                  </button>
                  {langMenuOpen && (
                    <div className="absolute right-0 mt-2 w-40 rounded-xl border border-[#BFD0CB] bg-white p-1.5 shadow-2xl z-50 text-[#2C4643]">
                      {(['en', 'te', 'hi'] as const).map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => {
                            setLanguage(code);
                            setLangMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${
                            language === code
                              ? 'bg-[#0B7268] text-white'
                              : 'hover:bg-[#F5F8F6] text-[#2C4643]'
                          }`}
                        >
                          <span>
                            {code === 'en' ? 'English' : code === 'te' ? 'తెలుగు' : 'हिंदी'}
                          </span>
                          <span className="text-[10px] opacity-75 uppercase">{code}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleNewChat}
                  title="New Chat"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowHistory((v) => !v)}
                  title="Chat History"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition cursor-pointer ${
                    showHistory
                      ? 'bg-[#0B7268] text-white'
                      : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                >
                  <Clock className="h-4 w-4" />
                </button>
              </div>
            </div>
            {historyError && (
              <p
                role="alert"
                className="border-b border-[#0B7268]/35 bg-[#F5F8F6] px-4 py-2.5 text-xs text-[#12316F]"
              >
                {historyError}
              </p>
            )}

            {/* History Panel OR Active Chat Messages */}
            {showHistory ? (
              <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#FFFFFF]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#095A54]">
                  Saved Conversations ({visibleHistory.length})
                </p>
                {visibleHistory.map((conv) => (
                  <div
                    key={conv.id}
                    className={`flex items-center justify-between rounded-xl border p-3 transition ${
                      conv.id === activeConv?.id
                        ? 'border-[#0B7268] bg-[#F5F8F6] shadow-xs'
                        : 'border-[#062B2A]/15 bg-white hover:bg-[#F5F8F6]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveId(conv.id);
                        setShowHistory(false);
                      }}
                      className="flex-1 text-left cursor-pointer"
                    >
                      <p className="text-sm font-bold text-[#062B2A] line-clamp-1">{conv.title}</p>
                      <p className="text-[11px] text-[#546C68]">
                        {conv.messages.length} turns ·{' '}
                        {new Date(conv.updated_at).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSoftDelete(conv.id)}
                      title="Delete Conversation"
                      className="ml-2 rounded-lg p-1.5 text-[#546C68] hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#FFFFFF]">
                {(activeConv?.messages || []).map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.sender === 'customer' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        msg.sender === 'customer'
                          ? 'bg-soft text-ink-primary font-medium rounded-br-sm shadow-xs'
                          : 'bg-white border border-[#062B2A]/15 text-[#2C4643] rounded-bl-sm shadow-xs'
                      }`}
                    >
                      {msg.text.split(/(\*\*[^*\n]+\*\*)/g).map((part, idx) =>
                        part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
                          <strong key={idx} className="font-bold">
                            {part.slice(2, -2)}
                          </strong>
                        ) : (
                          <React.Fragment key={idx}>{part}</React.Fragment>
                        )
                      )}
                    </div>

                    {msg.recommendations && msg.recommendations.length > 0 && (
                      <div className="mt-2.5 w-full space-y-2">
                        {msg.recommendations.map((card) => (
                          <div
                            key={card.id}
                            className="rounded-xl border border-[#062B2A]/18 bg-white p-3 shadow-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="inline-block rounded bg-[#F5F8F6] border border-[#0B7268]/40 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#095A54]">
                                  {card.type}
                                </span>
                                <h4 className="mt-1 text-sm font-bold text-[#062B2A]">{card.title}</h4>
                                <p className="text-xs text-[#546C68]">{card.subtitle}</p>
                              </div>
                            </div>
                            <div className="mt-2 flex items-center justify-between text-xs text-[#546C68]">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-[#0B7268]" />
                                {card.city}, {card.state}
                              </span>
                              <span className="font-bold text-[#062B2A] tabular-nums">
                                {card.priceLabel}
                              </span>
                            </div>
                            <div className="mt-2.5 flex items-center gap-2">
                              {Boolean(card.whatsappPhone && card.whatsappPhone.replace(/\D/g, '')) && (
                                <a
                                  href={`https://wa.me/${card.whatsappPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
                                    `Hi ${card.title}, I found you on Needora AI and would like to enquire.`
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#E3F1EC] border border-[#0B7268]/30 px-3 py-1.5 text-xs font-bold text-[#095A54] hover:bg-[#0B7268] hover:text-white transition-colors"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  WhatsApp
                                </a>
                              )}
                              <Link
                                href={card.href}
                                onClick={() => setIsOpen(false)}
                                className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#062B2A]/20 bg-[#062B2A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B7268] transition-colors"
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
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-[#0B7268]/35 bg-[#F5F8F6] px-3.5 py-2 text-xs font-medium text-[#062B2A]">
                    <span className="h-2 w-2 rounded-full bg-[#0B7268] animate-ping" />
                    Dora is scanning verified local listings…
                  </div>
                )}
                <div ref={bottomRef} />
              </div>
            )}

            {/* Quick Prompts + Composer */}
            <div className="border-t border-[#062B2A]/15 bg-white p-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 pb-1">
                {['Find shops', 'Explore reels', 'Local offers', 'Services'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => void sendMessage(chip)}
                    className="shrink-0 rounded-full border border-[#DAE5E1] bg-[#F5F8F6] px-3 py-1 text-[11px] font-semibold text-[#0C2422] hover:border-[#0B7268] hover:bg-[#E3F1EC] hover:text-[#095A54] cursor-pointer transition-colors"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage();
                }}
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  onClick={() => void handleVoiceSearch()}
                  title="Voice Query (Web Speech / Whisper)"
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer ${
                    isListening
                      ? 'border-blue-400 bg-blue-50 text-blue-700 animate-pulse'
                      : 'border-[#062B2A]/20 bg-white text-[#062B2A] hover:border-[#0B7268] hover:bg-[#F5F8F6]'
                  }`}
                >
                  <Mic className="h-4 w-4" />
                </button>
                <input
                  type="text"
                  aria-label="Ask Dora"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={15000}
                  placeholder={
                    isListening ? 'Listening… speak now' : 'Type your query…'
                  }
                  className="h-10 min-w-0 flex-1 rounded-xl border border-[#062B2A]/20 bg-white px-3 text-sm text-[#2C4643] placeholder:text-[#546C68] outline-none focus:border-[#062B2A]"
                />
                <button
                  type="submit"
                  aria-label="Send message to Dora"
                  disabled={!input.trim() || isLoading}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B7268] text-white hover:bg-[#095A54] disabled:opacity-40 cursor-pointer transition-colors"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </aside>
        </Modal>
      )}
      {!isOpen && (
        <button
          type="button"
          className="dora-launch"
          onClick={() => setIsOpen(true)}
          aria-label="Open Dora AI chat"
        >
          <DoraAvatar />
          <span><strong>Ask Dora</strong></span>
        </button>
      )}
    </>
  );
}
