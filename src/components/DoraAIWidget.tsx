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
  serverId?:string;
  id: string;
  title: string;
  is_deleted: boolean;
  deleted_at: string | null;
  updated_at: string;
  messages: DoraMessage[];
}

const HISTORY_STORAGE_KEY = 'needora_dora_conversations_v35';

function isNonCustomerRoute(path: string | null): boolean {
  if (!path) return true;
  const blocked = [
    '/dora',
    '/auth/',
    '/login',
    '/signup',
    '/admin',
    '/retailer',
    '/service-partner',
    '/provider',
    '/partner',
    '/merchant',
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
  const [accountId,setAccountId]=useState<string|null|undefined>(undefined);
  const [historyError,setHistoryError]=useState('');
  const [activeId, setActiveId] = useState<string>('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const hiddenWidget = isNonCustomerRoute(pathname);

  useEffect(() => {
    if (hiddenWidget) return;
    let active=true;
    const fresh=()=>{const conversation:DoraConversation={id:'conv-'+Date.now(),title:'New Conversation',is_deleted:false,deleted_at:null,updated_at:new Date().toISOString(),messages:[makeWelcomeMessage('en')]};setConversations([conversation]);setActiveId(conversation.id);};
    const load=async()=>{
      try{const response=await fetch('/api/auth/session',{cache:'no-store'});if(!response.ok)throw new Error('Session unavailable.');const identity=await response.json();if(!active)return;const id=identity.authenticated?identity.session.userId:null;setAccountId(id);setHistoryError('');
        if(id){const saved=await fetch('/api/dora/conversations',{cache:'no-store'});const body=await saved.json();if(!saved.ok)throw new Error(body.error);if(!active)return;if(body.conversations.length){setConversations(body.conversations);setActiveId(body.conversations[0].id);}else fresh();}
        else{const cached=JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY)||'[]') as DoraConversation[];if(cached.length){setConversations(cached);setActiveId(cached.find(row=>!row.is_deleted)?.id||'');}else fresh();}
      }catch{if(active){fresh();setHistoryError('Saved history could not be loaded. You can still search.');}}
    };void load();window.addEventListener('needora_auth_update',load);
    return()=>{active=false;window.removeEventListener('needora_auth_update',load);};
  },[hiddenWidget]);
  useEffect(()=>{if(accountId===null&&conversations.length){try{localStorage.setItem(HISTORY_STORAGE_KEY,JSON.stringify(conversations.slice(0,20)));}catch{}}},[conversations,accountId]);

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
    if (!hiddenWidget && typeof window !== 'undefined' && window.location.search.includes('openDora=1')) {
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

  // Soft-delete conversation matching TR Section 5.6 (is_deleted = true, deleted_at = now())
  const handleSoftDelete = async (convId: string) => {
    if(!window.confirm('Delete this conversation from your history?'))return;
    const conversation=conversations.find(row=>row.id===convId);
    if(conversation?.serverId){try{const response=await fetch('/api/dora/conversations',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:conversation.serverId,deleted:true})});const body=await response.json();if(!response.ok)throw new Error(body.error);setHistoryError('');}catch(error){setHistoryError(error instanceof Error?error.message:'Unable to delete conversation.');return;}}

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
      const res = await fetch('/api/dora/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          conversationId:accountId?activeConv.serverId:undefined,
          language,
          city: getStoredCity(),
        }),
      });
      const data = await res.json();
      if(accountId&&!data.conversationId)setHistoryError('This reply could not be saved. Please retry later.');
      const doraMsg: DoraMessage = {
        id: `msg-d-${crypto.randomUUID()}`,
        sender: 'dora_ai',
        text: data.reply || data.error || 'Here are the nearest verified Needora listings.',
        recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id
            ? { ...c, serverId:data.conversationId||c.serverId, updated_at: new Date().toISOString(), messages: [...c.messages, doraMsg] }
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
      {/* Persistent Bottom-Right Floating Pill (Beige & Forest Green UI, single Sparkles icon) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Ask Dora AI"
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-[#183f36] px-5 py-3 text-sm font-semibold text-white shadow-xl ring-1 ring-white/15 transition-all hover:scale-[1.03] hover:bg-[#285747]"
        >
          <Sparkles className="h-4 w-4 text-[#ed6c37]" />
          <span>Ask Dora</span>
        </button>
      )}

      {/* Slide-Over Drawer: 420px Desktop, 100% Mobile */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#152e26]/40 backdrop-blur-[2px]">
          <aside className="flex h-full w-full sm:w-[420px] flex-col bg-[#faf9f5] shadow-2xl border-l border-[#e5e7df]">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-[#255447] bg-[#183f36] px-4 py-3 text-white relative">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ed6c37] text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold leading-tight">Dora AI Assistant</p>
                  <p className="text-[11px] text-[#DDE8DC]">Nidamanuru, Vijayawada &amp; Ramavarapadu · Zero Fee</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {/* Language Switcher Inside Compact Globe Shape */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setLangMenuOpen((v) => !v)}
                    title="Voice & Chat Language"
                    aria-label="Choose Dora Language"
                    className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold transition cursor-pointer ${
                      langMenuOpen ? 'bg-[#ed6c37] text-white' : 'bg-white/15 hover:bg-white/25 text-white'
                    }`}
                  >
                    <Globe className="h-3.5 w-3.5" />
                    <span className="uppercase">{language}</span>
                  </button>
                  {langMenuOpen && (
                    <div className="absolute right-0 mt-2 w-40 rounded-xl border border-[#e5e7df] bg-[#faf9f5] p-1.5 shadow-xl z-50 text-[#182b2a]">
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
                              ? 'bg-[#183f36] text-white'
                              : 'hover:bg-[#edf0e8] text-[#182b2a]'
                          }`}
                        >
                          <span>{code === 'en' ? 'English' : code === 'te' ? 'తెలుగు' : 'हिंदी'}</span>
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
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowHistory((v) => !v)}
                  title="Chat History"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition cursor-pointer ${
                    showHistory ? 'bg-[#ed6c37] text-white' : 'bg-white/10 hover:bg-white/20'
                  }`}
                >
                  <Clock className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close Dora Drawer"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {historyError&&<p role="alert" className="border-b bg-amber-50 px-4 py-3 text-xs text-amber-800">{historyError}</p>}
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
                {['Split AC gas refill', 'Daikin AC Nidamanuru', 'Emergency plumber'].map((chip) => (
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
                  aria-label="Ask Dora"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    isListening ? 'Listening… speak now' : 'Ask Dora in EN, తెలుగు or हिंदी…'
                  }
                  className="h-10 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-navy-900"
                />
                <button
                  type="submit"
                  aria-label="Send message to Dora"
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
