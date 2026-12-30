'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { openedText, pageToOpen } from '@/lib/dora/openPage';
import { ArrowUp, ChevronRight, History, MessageCircle, Mic, SquarePen, Trash2 } from 'lucide-react';
import { Modal } from './ui/Controls';
import { getStoredCity } from '@/lib/preferences';
import DoraAvatar from './DoraAvatar';
import DoraRobot, { DoraBackdrop, DoraSeat } from './DoraRobot';
import DoraReply from './DoraReply';
import DoraLanguage from './DoraLanguage';

const PROMPTS = {
  en: ['Shops near me', 'Find an electrician', 'AC repair', 'Today’s offers'],
  te: ['నా దగ్గర దుకాణాలు', 'ఎలక్ట్రీషియన్ కావాలి', 'AC రిపేర్', 'ఈరోజు ఆఫర్లు'],
  hi: ['मेरे पास की दुकानें', 'इलेक्ट्रीशियन चाहिए', 'AC रिपेयर', 'आज के ऑफ़र'],
};
const THINKING = { en: 'Thinking…', te: 'ఆలోచిస్తున్నాను…', hi: 'सोच रही हूँ…' };
const ASK = { en: 'Ask for a shop, product or service', te: 'దుకాణం, వస్తువు లేదా సేవ అడగండి', hi: 'दुकान, सामान या सेवा पूछें' };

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


function isNonCustomerRoute(path: string | null): boolean {
  if (!path) return false;
  const blocked = [
    '/business',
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
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState<'en' | 'te' | 'hi'>('en');
  const [isListening, setIsListening] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [conversations, setConversations] = useState<DoraConversation[]>([]);
  const [accountId, setAccountId] = useState<string | null | undefined>(undefined);
  const [typingId, setTypingId] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [activeId, setActiveId] = useState<string>('');
  const bodyRef = useRef<HTMLDivElement | null>(null);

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
          fresh();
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
    // Only the list moves. scrollIntoView would also push the chat window itself.
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: 'smooth' });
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

  const chooseLanguage = (code: 'en' | 'te' | 'hi') => {
    setLanguage(code);
    // A chat that has not started greets the person again in their language.
    setConversations((prev) => prev.map((c) => (c.id === activeConv?.id && c.messages.length === 1 && c.messages[0].id.startsWith('welcome-') ? { ...c, messages: [makeWelcomeMessage(code)] } : c)));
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

    // "Open salon category" opens the page straight away instead of describing it.
    const page = pageToOpen(text);
    if (page) {
      const reply: DoraMessage = { id: `msg-d-${crypto.randomUUID()}`, sender: 'dora_ai', text: openedText(language, page.name) };
      setConversations((prev) => prev.map((c) => (c.id === activeConv.id ? { ...c, messages: [...c.messages, reply] } : c)));
      // On a phone the chat covers the page, so it steps aside.
      if (window.matchMedia('(max-width: 767px)').matches) setIsOpen(false);
      // A directory that is already open only reads a new category when it loads.
      if (page.href.split('?')[0] === window.location.pathname) window.location.assign(page.href);
      else router.push(page.href);
      return;
    }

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
      setTypingId(doraMsg.id);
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
            <DoraBackdrop />
            <header className="dora-head">
              <h2>Dora</h2>
              <DoraLanguage value={language} onChange={chooseLanguage} />
              <button type="button" onClick={handleNewChat} aria-label="New chat" title="New chat"><SquarePen size={19} /></button>
              <button type="button" onClick={() => setShowHistory((open) => !open)} aria-label="Past chats" title="Past chats" aria-pressed={showHistory}><History size={19} /></button>
            </header>
            {historyError && <p role="alert" className="dora-problem">{historyError}</p>}

            {showHistory ? (
              <div className="dora-body">
                <h3>Past chats</h3>
                <ul className="dora-history">
                  {visibleHistory.map((conv) => (
                    <li key={conv.id}>
                      <button type="button" aria-current={conv.id === activeConv?.id || undefined} onClick={() => { setActiveId(conv.id); setShowHistory(false); }}>
                        <strong>{conv.title === 'New Conversation' ? 'New chat' : conv.title}</strong>
                        <small>{new Date(conv.updated_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</small>
                      </button>
                      <button type="button" onClick={() => void handleSoftDelete(conv.id)} aria-label={`Delete ${conv.title}`}><Trash2 size={17} /></button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div ref={bodyRef} className="dora-body" aria-live="polite">
                {(activeConv?.messages || []).map((msg) => (
                  <div key={msg.id} id={`dora-${msg.id}`} className={msg.sender === 'customer' ? 'dora-mine' : 'dora-reply'}>
                    {msg.sender === 'customer' ? <p>{msg.text}</p> : (
                      <DoraReply
                        text={msg.text}
                        typing={msg.id === typingId}
                        onTyped={() => {
                          setTypingId('');
                          // Results start in view instead of the list jumping to its end.
                          if (msg.recommendations?.length) requestAnimationFrame(() => {
                            const answer = document.getElementById(`dora-${msg.id}`);
                            if (answer) bodyRef.current?.scrollTo({ top: answer.offsetTop - 14, behavior: 'smooth' });
                          });
                        }}
                      />
                    )}
                    {msg.id !== typingId && msg.recommendations && msg.recommendations.length > 0 && (
                      <ul className="dora-results">
                        {msg.recommendations.map((card) => {
                          const whatsapp = card.whatsappPhone?.replace(/\D/g, '');
                          return (
                            <li key={card.id}>
                              <Link href={card.href} onClick={() => setIsOpen(false)}>
                                <span>
                                  <strong>{card.title}</strong>
                                  <small>{card.subtitle}</small>
                                  <small>{card.city}</small>
                                </span>
                                <ChevronRight size={18} aria-hidden="true" />
                              </Link>
                              <div>
                                <b>{card.priceLabel}</b>
                                {whatsapp && (
                                  <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hi, I found ${card.title} on Needora and would like to ask about it.`)}`} target="_blank" rel="noopener noreferrer">
                                    <MessageCircle size={16} aria-hidden="true" /> WhatsApp
                                  </a>
                                )}
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                ))}
                {(activeConv?.messages.length || 0) <= 1 && !isLoading && (
                  <div className="dora-prompts">
                    {PROMPTS[language].map((prompt) => <button key={prompt} type="button" onClick={() => void sendMessage(prompt)}>{prompt}</button>)}
                  </div>
                )}
                {isLoading && <p role="status" className="dora-looking">{THINKING[language]}</p>}
              </div>
            )}

            <form className="dora-ask" onSubmit={(event) => { event.preventDefault(); void sendMessage(); }}>
              <DoraSeat mood={isLoading ? 'think' : typingId ? 'talk' : !showHistory && (activeConv?.messages.length || 0) <= 1 ? 'wave' : 'away'} />
              <button type="button" onClick={() => void handleVoiceSearch()} aria-label="Speak" title="Speak" aria-pressed={isListening}><Mic size={20} /></button>
              <input type="text" aria-label="Ask Dora" value={input} onChange={(event) => setInput(event.target.value)} maxLength={15000} placeholder={isListening ? 'Listening…' : ASK[language]} />
              <button type="submit" aria-label="Send" disabled={!input.trim() || isLoading}><ArrowUp size={20} /></button>
            </form>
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
          <DoraRobot />
          <span className="dora-pill"><DoraAvatar /><strong>Ask Dora</strong></span>
        </button>
      )}
    </>
  );
}
