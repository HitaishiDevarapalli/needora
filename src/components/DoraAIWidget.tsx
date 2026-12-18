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
  Globe,
} from 'lucide-react';
import DoraMascot3D from '@/components/three/DoraMascot3D';
import DoraWalkingLauncher from '@/components/DoraWalkingLauncher';
import { getStoredCity } from '@/lib/preferences';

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
        : 'Hi! I am Dora AI. Ask me to find verified shops, products, or technicians in Nidamanuru, Vijayawada & Ramavarapadu (₹0 platform fee).';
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

  useEffect(() => {
    const handleOpenDora = (e: Event) => {
      if (hiddenWidget) return;
      const detail = (e as CustomEvent<{ query?: string }>).detail;
      setIsOpen(true);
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

      const res = await fetch('/api/dora/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          conversationId: accountId ? activeConv.serverId : undefined,
          language,
          city: getStoredCity(),
          history: historyPayload,
        }),
      });
      const data = await res.json();
      if (accountId && !data.conversationId) {
        setHistoryError('This reply could not be saved. Please retry later.');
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
          void sendMessage(transcript);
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
          if (d.transcript) void sendMessage(d.transcript);
        };
        recorder.start();
        setTimeout(() => recorder.stop(), 4000);
      } catch {
        setIsListening(false);
      }
    }
  };

  const doraMood = isListening ? 'listening' : isLoading ? 'thinking' : 'idle';

  return (
    <>
      {/* Floating Ask Dora Card Launcher */}
      {!isOpen && (
        <DoraWalkingLauncher
          onOpen={() => setIsOpen(true)}
          language={language}
          onChangeLanguage={setLanguage}
          onOpenNewChat={() => {
            handleNewChat();
            setShowHistory(false);
            setIsOpen(true);
          }}
          onOpenHistory={() => {
            setShowHistory(true);
            setIsOpen(true);
          }}
          onVoiceAsk={() => {
            setIsOpen(true);
            void handleVoiceSearch();
          }}
          onQuickAsk={(q) => {
            setIsOpen(true);
            void sendMessage(q);
          }}
        />
      )}

      {/* Royal Porcelain & Heritage Blue Slide-Over Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#584632]/45 backdrop-blur-xs">
          <aside className="flex h-[100dvh] w-full max-w-full sm:w-[430px] flex-col bg-[#FFFFFF] text-[#2D2116] shadow-2xl border-l border-[#584632]/20">
            {/* Drawer Header */}
            <div className="flex items-center justify-between gap-2 border-b border-[#F4D9A0]/25 bg-gradient-to-r from-[#584632] via-[#4A3A29] to-[#3E3021] px-3 sm:px-4 py-3 text-white relative">
              <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
                <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-[#F4D9A0]/18 border border-[#F4D9A0]/50 text-[#F4D9A0]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold leading-tight text-white">Dora AI Concierge</p>
                  <p className="truncate text-[10px] sm:text-[11px] text-[#e6d7bd]">
                    Nidamanuru, Vijayawada &amp; Ramavarapadu · Zero Fee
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
                        ? 'bg-[#F4D9A0] text-[#1b130e] border-[#F4D9A0]'
                        : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                    }`}
                  >
                    <Globe className="h-3.5 w-3.5" />
                    <span className="uppercase">{language}</span>
                  </button>
                  {langMenuOpen && (
                    <div className="absolute right-0 mt-2 w-40 rounded-xl border border-[#584632]/20 bg-white p-1.5 shadow-2xl z-50 text-[#2D2116]">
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
                              ? 'bg-[#584632] text-[#f7e8bf]'
                              : 'hover:bg-[#FAF3E3] text-[#2D2116]'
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
                      ? 'bg-[#F4D9A0] text-[#1b130e]'
                      : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                >
                  <Clock className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close Dora Drawer"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Interactive 3D Dora AI Stage */}
            {!showHistory && (
              <div className="relative h-32 sm:h-40 shrink-0 border-b border-[#F4D9A0]/30 bg-[radial-gradient(ellipse_at_28%_50%,rgba(232,197,116,0.22),#584632_64%,#241812_100%)] overflow-hidden flex items-center justify-between px-3 sm:px-4">
                <div className="w-24 h-24 sm:w-36 sm:h-36 shrink-0">
                  <DoraMascot3D mood={doraMood} compact />
                </div>
                <div className="min-w-0 flex-1 pl-2 space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#F4D9A0]">
                    {isListening
                      ? 'Listening to voice…'
                      : isLoading
                        ? 'Scanning nearby listings…'
                        : 'Live 3D Local Guide'}
                  </span>
                  <p className="text-xs leading-relaxed text-[#f2eadc]">
                    Ask in English, Telugu, or Hindi for instant shops, prices, and verified home
                    technicians nearby.
                  </p>
                  <Link
                    href="/dora"
                    onClick={() => setIsOpen(false)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F4D9A0] hover:text-white"
                  >
                    Open full Dora studio <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            )}

            {historyError && (
              <p
                role="alert"
                className="border-b border-[#C8792C]/35 bg-[#faf4e6] px-4 py-2.5 text-xs text-[#6f4c12]"
              >
                {historyError}
              </p>
            )}

            {/* History Panel OR Active Chat Messages */}
            {showHistory ? (
              <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#FFFFFF]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#8c6419]">
                  Saved Conversations ({visibleHistory.length})
                </p>
                {visibleHistory.map((conv) => (
                  <div
                    key={conv.id}
                    className={`flex items-center justify-between rounded-xl border p-3 transition ${
                      conv.id === activeConv?.id
                        ? 'border-[#C8792C] bg-[#faf4e6] shadow-xs'
                        : 'border-[#584632]/15 bg-white hover:bg-[#FAF3E3]'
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
                      <p className="text-sm font-bold text-[#584632] line-clamp-1">{conv.title}</p>
                      <p className="text-[11px] text-[#6E5A47]">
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
                      className="ml-2 rounded-lg p-1.5 text-[#6E5A47] hover:bg-red-50 hover:text-red-700 cursor-pointer"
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
                          ? 'bg-[#584632] text-[#FFFFFF] font-medium rounded-br-sm shadow-xs'
                          : 'bg-white border border-[#584632]/15 text-[#2D2116] rounded-bl-sm shadow-xs'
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
                            className="rounded-xl border border-[#584632]/18 bg-white p-3 shadow-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="inline-block rounded bg-[#faf4e6] border border-[#C8792C]/40 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#8c6419]">
                                  {card.type}
                                </span>
                                <h4 className="mt-1 text-sm font-bold text-[#584632]">{card.title}</h4>
                                <p className="text-xs text-[#6E5A47]">{card.subtitle}</p>
                              </div>
                            </div>
                            <div className="mt-2 flex items-center justify-between text-xs text-[#6E5A47]">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-[#C8792C]" />
                                {card.city}, {card.state}
                              </span>
                              <span className="font-bold text-[#584632] tabular-nums">
                                {card.priceLabel}
                              </span>
                            </div>
                            <div className="mt-2.5 flex items-center gap-2">
                              <a
                                href={`https://wa.me/${card.whatsappPhone}?text=${encodeURIComponent(
                                  `Hi ${card.title}, I found you on Needora AI and would like to enquire.`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#F4D9A0] to-[#C8792C] px-3 py-1.5 text-xs font-bold text-[#1b130e] hover:brightness-105"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                WhatsApp
                              </a>
                              <Link
                                href={card.href}
                                onClick={() => setIsOpen(false)}
                                className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#584632]/20 bg-[#584632] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1a3666]"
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
                  <div className="inline-flex items-center gap-2 rounded-2xl border border-[#C8792C]/35 bg-[#faf4e6] px-3.5 py-2 text-xs font-medium text-[#3a251a]">
                    <span className="h-2 w-2 rounded-full bg-[#C8792C] animate-ping" />
                    Dora is scanning verified local listings…
                  </div>
                )}
                <div ref={bottomRef} />
              </div>
            )}

            {/* Quick Prompts + Composer */}
            <div className="border-t border-[#584632]/15 bg-[#FAF3E3] p-3 space-y-2.5">
              <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {['Split AC gas refill', 'Daikin AC Nidamanuru', 'Emergency plumber'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => void sendMessage(chip)}
                    className="shrink-0 rounded-full border border-[#584632]/20 bg-white px-3 py-1 text-[11px] font-semibold text-[#584632] hover:border-[#C8792C] hover:bg-[#faf4e6] cursor-pointer transition-colors"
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
                      ? 'border-red-400 bg-red-50 text-red-700 animate-pulse'
                      : 'border-[#584632]/20 bg-white text-[#584632] hover:border-[#C8792C] hover:bg-[#faf4e6]'
                  }`}
                >
                  <Mic className="h-4 w-4" />
                </button>
                <input
                  type="text"
                  aria-label="Ask Dora"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    isListening ? 'Listening… speak now' : 'Ask Dora in EN, తెలుగు or हिंदी…'
                  }
                  className="h-10 flex-1 rounded-xl border border-[#584632]/20 bg-white px-3 text-sm text-[#2D2116] placeholder:text-[#7c6658] outline-none focus:border-[#584632]"
                />
                <button
                  type="submit"
                  aria-label="Send message to Dora"
                  disabled={!input.trim() || isLoading}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#584632] text-[#f7e8bf] hover:bg-[#1a3666] disabled:opacity-40 cursor-pointer transition-colors"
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
