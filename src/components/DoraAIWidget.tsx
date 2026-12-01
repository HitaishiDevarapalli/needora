'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sparkles, X, Send, ChevronRight, ExternalLink, Mic } from 'lucide-react';
import { getStoredBusinesses } from '@/lib/storage';

export default function DoraAIWidget() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<'English' | 'తెలుగు' | 'हिंदी'>('English');
  const [isListening, setIsListening] = useState(false);
  const [messages, setMessages] = useState<Array<{ sender: 'dora' | 'user'; text: string; link?: string }>>([
    {
      sender: 'dora',
      text: 'Hi! I am Dora, Needora AI. Need help finding a local service or listing your shop for free?',
    },
  ]);

  if (pathname === '/dora') {
    return null;
  }

  const handleLanguageSwitch = (lang: 'English' | 'తెలుగు' | 'हिंदी') => {
    setSelectedLanguage(lang);
    if (lang === 'తెలుగు') {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'dora',
          text: 'నమస్కారం! హోమ్ డెకర్, క్లీనింగ్, స్థానిక దుకాణాలు లేదా ఉచిత వ్యాపార నమోదు గురించి ఏదైనా అడగండి.',
        },
      ]);
    } else if (lang === 'हिंदी') {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'dora',
          text: 'नमस्ते! होम डेकोर, क्लीनिंग, स्थानीय दुकानों या मुफ्त दुकान जोड़ने के बारे में कुछ भी पूछें।',
        },
      ]);
    }
  };

  const handleToggleVoice = () => {
    const SpeechRecognition =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }
    if (isListening) {
      setIsListening(false);
      return;
    }

    const RecConstructor = SpeechRecognition as new () => {
      continuous: boolean;
      interimResults: boolean;
      lang: string;
      start: () => void;
      onresult: (ev: { results: { [key: number]: { [key: number]: { transcript: string } } } }) => void;
      onerror: () => void;
      onend: () => void;
    };
    const rec = new RecConstructor();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang =
      selectedLanguage === 'తెలుగు'
        ? 'te-IN'
        : selectedLanguage === 'हिंदी'
        ? 'hi-IN'
        : 'en-IN';

    setIsListening(true);
    rec.start();

    rec.onresult = (ev) => {
      const text = ev.results[0][0].transcript;
      setInput(text);
      setIsListening(false);
      processQuery(text);
    };

    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
  };

  const processQuery = (queryText: string) => {
    const query = queryText.trim();
    if (!query) return;

    setMessages((prev) => [...prev, { sender: 'user', text: query }]);
    setInput('');

    setTimeout(() => {
      const q = query.toLowerCase();

      if (
        q.includes('pay') ||
        q.includes('upi') ||
        q.includes('price') ||
        q.includes('డబ్బు') ||
        q.includes('చెల్లింపు') ||
        q.includes('ఫీజు') ||
        q.includes('पैसा') ||
        q.includes('भुगतान') ||
        q.includes('फीस')
      ) {
        setMessages((prev) => [
          ...prev,
          {
            sender: 'dora',
            text:
              selectedLanguage === 'తెలుగు'
                ? 'Needora లో 100% ఆన్‌లైన్ పేమెంట్లు ఉండవు! స్థానిక వ్యాపారులకు ఉచితంగా ఎంక్వైరీలు పంపవచ్చు.'
                : selectedLanguage === 'हिंदी'
                ? 'Needora पर पूछताछ 100% मुफ्त है! कोई मध्यस्थ शुल्क नहीं लिया जाता।'
                : 'Needora enquiries are 100% free with zero platform fees! You connect directly with local businesses.',
            link: '/services',
          },
        ]);
      } else if (
        q.includes('list') ||
        q.includes('register') ||
        q.includes('business') ||
        q.includes('నమోదు') ||
        q.includes('షాప్') ||
        q.includes('రజిస్టర్') ||
        q.includes('दुकान') ||
        q.includes('लिस्ट')
      ) {
        setMessages((prev) => [
          ...prev,
          {
            sender: 'dora',
            text:
              selectedLanguage === 'తెలుగు'
                ? 'మీ దుకాణాన్ని Needora లో 2 నిమిషాల్లో ఉచితంగా నమోదు చేసుకోవచ్చు!'
                : selectedLanguage === 'हिंदी'
                ? 'अपनी दुकान को Needora पर 2 मिनट में बिल्कुल मुफ्त लिस्ट करें!'
                : 'You can list your business on Needora completely free in 2 minutes!',
            link: '/listing',
          },
        ]);
      } else {
        const businesses = getStoredBusinesses();
        const found = businesses.filter(
          (b) =>
            b.name.toLowerCase().includes(q) ||
            b.category.toLowerCase().includes(q)
        );
        if (found.length > 0) {
          setMessages((prev) => [
            ...prev,
            {
              sender: 'dora',
              text: `Found ${found.length} local listing(s) matching "${query}". Check our Explore page!`,
              link: '/explore',
            },
          ]);
        } else {
          setMessages((prev) => [
            ...prev,
            {
              sender: 'dora',
              text:
                selectedLanguage === 'తెలుగు'
                  ? 'మా వద్ద ధృవీకరించబడిన హోమ్ డెకర్, క్లీనింగ్, రిపేర్ సర్వీసులు అందుబాటులో ఉన్నాయి!'
                  : selectedLanguage === 'हिंदी'
                  ? 'हमारे पास सत्यापित होम डेकोर, क्लीनिंग और रिपेयर सेवाएं उपलब्ध हैं!'
                  : 'Explore our verified local categories or ask me for any neighborhood service!',
              link: '/categories',
            },
          ]);
        }
      }
    }, 350);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    processQuery(input);
  };

  return (
    <div className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-40 font-sans">
      {/* Single Floating Ask Dora Element */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-4 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-full shadow-lg hover:shadow-xl transition-all cursor-pointer"
          aria-label="Ask Dora AI"
        >
          <Sparkles className="w-4 h-4 text-accent-100" />
          <span className="text-xs sm:text-sm font-semibold">Ask Dora</span>
        </button>
      )}

      {/* Floating Chat Drawer */}
      {isOpen && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-[320px] sm:w-[360px] overflow-hidden flex flex-col">
          <div className="p-4 bg-brand-600 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-accent-100" />
              </div>
              <div>
                <h4 className="text-xs font-bold leading-tight">Dora AI Assistant</h4>
                <div className="flex items-center gap-1 mt-1">
                  {(['English', 'తెలుగు', 'हिंदी'] as const).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => handleLanguageSwitch(l)}
                      className={`text-[10px] px-1.5 py-0.5 rounded font-semibold transition-colors cursor-pointer ${
                        selectedLanguage === l
                          ? 'bg-white text-brand-800'
                          : 'text-white/80 hover:text-white'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <Link
                href="/dora"
                className="p-1.5 hover:bg-white/20 rounded-lg text-white transition-colors"
                title="Open Fullscreen Page"
              >
                <ExternalLink className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close Dora chat"
                className="p-1.5 hover:bg-white/20 rounded-lg text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-4 space-y-2.5 max-h-[280px] overflow-y-auto bg-slate-50 text-xs">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`p-3 rounded-2xl max-w-[85%] leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-brand-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  <p>{m.text}</p>
                  {m.link && (
                    <Link
                      href={m.link}
                      onClick={() => setIsOpen(false)}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 hover:underline"
                    >
                      <span>Explore now</span>
                      <ChevronRight className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            className="p-2.5 border-t border-slate-100 bg-white flex items-center gap-2"
          >
            <button
              type="button"
              onClick={handleToggleVoice}
              title={`Voice in ${selectedLanguage}`}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                isListening
                  ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              <Mic className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                selectedLanguage === 'తెలుగు'
                  ? 'స్థానిక దుకాణాలు లేదా సర్వీసులు...'
                  : selectedLanguage === 'हिंदी'
                  ? 'स्थानीय दुकानें या सेवाएं...'
                  : 'Ask about local services...'
              }
              className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 text-slate-800"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="p-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white rounded-xl transition-colors cursor-pointer"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
