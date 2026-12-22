'use client';

import React, { useState } from 'react';
import { Clock, Globe, Maximize2, Mic, Plus, Sparkles, X } from 'lucide-react';
import styles from './DoraWalkingLauncher.module.css';

export default function DoraWalkingLauncher({
  onOpen,
  onQuickAsk,
  language = 'en',
  onChangeLanguage,
  onOpenNewChat,
  onOpenHistory,
  onVoiceAsk,
}: {
  onOpen: () => void;
  onQuickAsk?: (query: string) => void;
  language?: 'en' | 'te' | 'hi';
  onChangeLanguage?: (lang: 'en' | 'te' | 'hi') => void;
  onOpenNewChat?: () => void;
  onOpenHistory?: () => void;
  onVoiceAsk?: () => void;
}) {
  const [expandedCard, setExpandedCard] = useState(false);
  const [promptInput, setPromptInput] = useState('');
  const [langMenu, setLangMenu] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = promptInput.trim();
    if (q && onQuickAsk) {
      setPromptInput('');
      onQuickAsk(q);
    } else {
      onOpen();
    }
  };

  return (
    <div className={styles.wrapper}>
      {expandedCard ? (
        <div className="relative pointer-events-auto">
          {/* Hovering Dora Robot peeking cleanly above the top edge of the card */}
          <div
            aria-hidden="true"
            className="pointer-events-none relative z-20 mx-auto -mb-8 flex h-[78px] w-[96px] items-end justify-center"
          >
            <div className={styles.fallbackBot} style={{ transform: 'scale(0.86)' }}>
            <svg
          viewBox="0 0 120 138"
          className={styles.fallbackSvg}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <radialGradient id="doraBody" cx="35%" cy="22%" r="75%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#F5F8FC" />
              <stop offset="100%" stopColor="#B8C7E6" />
            </radialGradient>
            <linearGradient id="doraAmber" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#EAF3FF" />
              <stop offset="55%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#143D8F" />
            </linearGradient>
            <linearGradient id="doraMocha" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3E4E6F" />
              <stop offset="100%" stopColor="#1D273B" />
            </linearGradient>
            <linearGradient id="doraFireOuter" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#EAF3FF" />
              <stop offset="55%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#123C8F" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="doraFireInner" x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#F5F8FF" />
              <stop offset="60%" stopColor="#EAF3FF" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Cute Little Thruster Fire Below Hovering Pod */}
          <g>
            <ellipse cx="60" cy="112" rx="14" ry="4" fill="#EAF3FF" fillOpacity="0.4" />
            <path
              d="M 50 102 Q 52 124 60 133 Q 68 124 70 102 Z"
              fill="url(#doraFireOuter)"
              className={styles.fallbackFlameOuter}
            />
            <path
              d="M 54.5 102 Q 56 118 60 124 Q 64 118 65.5 102 Z"
              fill="url(#doraFireInner)"
              className={styles.fallbackFlameInner}
            />
            <circle cx="52" cy="123" r="1.4" fill="#EAF3FF" fillOpacity="0.8" />
            <circle cx="68" cy="121" r="1.2" fill="#2563EB" fillOpacity="0.85" />
          </g>

          {/* Left Arm */}
          <g>
            <ellipse
              cx="30"
              cy="81"
              rx="7.5"
              ry="14"
              transform="rotate(24 30 81)"
              fill="url(#doraBody)"
              stroke="#0B1830"
              strokeOpacity="0.22"
              strokeWidth="1.2"
            />
          </g>

          {/* Right Waving Arm */}
          <g className={styles.fallbackWaveGroup}>
            <ellipse
              cx="90"
              cy="66"
              rx="7.5"
              ry="14.5"
              transform="rotate(42 90 66)"
              fill="url(#doraBody)"
              stroke="#0B1830"
              strokeOpacity="0.22"
              strokeWidth="1.2"
            />
          </g>

          {/* Tapered Rounded Hovering Pod Body */}
          <path
            d="M 35 66 C 35 88, 46 105, 60 105 C 74 105, 85 88, 85 66 Z"
            fill="url(#doraBody)"
            stroke="#0B1830"
            strokeOpacity="0.2"
            strokeWidth="1.4"
          />
          {/* Cute Chest Shield (Burnt Amber + Champagne Gold) */}
          <path
            d="M 48 73 Q 60 71 72 73 Q 73 88 60 94 Q 47 88 48 73 Z"
            fill="url(#doraAmber)"
            stroke="#0B1830"
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />

          {/* Headset Ear-Cups & Tall Sleek Antenna Fins */}
          <path
            d="M 22 21 L 28 19 L 30 39 L 21 39 Z"
            fill="url(#doraAmber)"
            stroke="#0B1830"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M 98 21 L 92 19 L 90 39 L 99 39 Z"
            fill="url(#doraAmber)"
            stroke="#0B1830"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <rect
            x="18"
            y="34"
            width="10"
            height="18"
            rx="5"
            fill="url(#doraBody)"
            stroke="#0B1830"
            strokeOpacity="0.3"
            strokeWidth="1.4"
          />
          <circle cx="22" cy="43" r="2.2" fill="#0B1830" />
          <rect
            x="92"
            y="34"
            width="10"
            height="18"
            rx="5"
            fill="url(#doraBody)"
            stroke="#0B1830"
            strokeOpacity="0.3"
            strokeWidth="1.4"
          />
          <circle cx="98" cy="43" r="2.2" fill="#0B1830" />

          {/* Top Rounded Crown Cap */}
          <rect
            x="47"
            y="9"
            width="26"
            height="10"
            rx="5"
            fill="#EAF3FF"
            stroke="#0B1830"
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />

          {/* Rounded Robot Head */}
          <rect
            x="24"
            y="15"
            width="72"
            height="53"
            rx="26.5"
            fill="url(#doraBody)"
            stroke="#0B1830"
            strokeOpacity="0.25"
            strokeWidth="1.5"
          />

          {/* Deep Mocha Visor */}
          <rect
            x="32"
            y="24"
            width="56"
            height="34"
            rx="17"
            fill="url(#doraMocha)"
            stroke="#EAF3FF"
            strokeOpacity="0.7"
            strokeWidth="1.4"
          />

          {/* Happy Curved Glowing Eyes (^ ^) in Champagne Gold */}
          <g className={styles.fallbackEyes}>
            <path
              d="M 41.5 41 Q 47 34 52.5 41"
              stroke="#EAF3FF"
              strokeWidth="3.8"
              strokeLinecap="round"
            />
            <path
              d="M 67.5 41 Q 73 34 78.5 41"
              stroke="#EAF3FF"
              strokeWidth="3.8"
              strokeLinecap="round"
            />
          </g>
        </svg>
            </div>
          </div>

          <div
            className="relative z-10 w-[min(310px,calc(100vw-28px))] max-h-[calc(100dvh-28px)] overflow-y-auto rounded-[26px] border border-[#2563EB]/35 shadow-[0_24px_54px_-14px_rgba(11, 24, 48,0.4)]"
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 0%, #F5F8FC 56%, #EAF3FF 100%)',
            }}
          >
          {/* Compact Dora AI Top Nav Bar: Expand, Language (EN/TE/HI), + New Chat, History, Close */}
          <div className="flex items-center justify-between gap-1.5 px-3 pt-3">
            <button
              type="button"
              onClick={onOpen}
              title="Expand full Dora AI chat"
              aria-label="Expand full Dora AI chat"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B1830]/12 text-[#0B1830] hover:bg-[#0B1830] hover:text-white transition cursor-pointer"
            >
              <Maximize2 size={13} />
            </button>

            <div className="flex items-center gap-1">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setLangMenu((v) => !v)}
                  title="Select Language (EN / TE / HI)"
                  aria-label="Select Language"
                  className="inline-flex h-7 items-center gap-1 rounded-full border border-[#0B1830]/20 bg-white px-2 text-[10px] font-bold uppercase text-[#0B1830] hover:bg-[#0B1830] hover:text-white transition cursor-pointer"
                >
                  <Globe size={11} />
                  <span>{language}</span>
                </button>
                {langMenu && (
                  <div className="absolute right-0 mt-1.5 w-28 rounded-xl border border-[#0B1830]/20 bg-white p-1 shadow-xl z-50 text-[#334155]">
                    {(['en', 'te', 'hi'] as const).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          onChangeLanguage?.(code);
                          setLangMenu(false);
                        }}
                        className={`w-full flex items-center justify-between rounded-lg px-2 py-1.5 text-[11px] font-semibold cursor-pointer ${
                          language === code
                            ? 'bg-[#0B1830] text-white'
                            : 'hover:bg-[#F5F8FC] text-[#334155]'
                        }`}
                      >
                        <span>{code === 'en' ? 'English' : code === 'te' ? 'తెలుగు' : 'हिंदी'}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => (onOpenNewChat ? onOpenNewChat() : onOpen())}
                title="New Chat"
                aria-label="New Chat"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B1830]/12 text-[#0B1830] hover:bg-[#0B1830] hover:text-white transition cursor-pointer"
              >
                <Plus size={14} />
              </button>

              <button
                type="button"
                onClick={() => (onOpenHistory ? onOpenHistory() : onOpen())}
                title="Chat History & Timestamps"
                aria-label="Chat History"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B1830]/12 text-[#0B1830] hover:bg-[#0B1830] hover:text-white transition cursor-pointer"
              >
                <Clock size={13} />
              </button>

              <button
                type="button"
                onClick={() => setExpandedCard(false)}
                aria-label="Minimize Ask Dora card"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0B1830]/12 text-[#0B1830] hover:bg-[#0B1830] hover:text-white transition cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Floating Prompt Chips (MakeMyTrip Ask Myra style in Needora Mocha & Amber) */}
          <div className="mt-3 space-y-2.5 px-4 pb-3">
            <button
              type="button"
              onClick={() =>
                onQuickAsk ? onQuickAsk('Best boutiques near Nidamanuru') : onOpen()
              }
              className="ml-auto block max-w-[85%] rounded-2xl border border-[#0B1830]/12 bg-white px-3.5 py-2 text-left text-xs shadow-sm transition hover:-translate-y-0.5 hover:border-[#2563EB]/45 cursor-pointer"
            >
              <span className="block font-bold text-[#2563EB]">Best boutiques</span>
              <span className="text-[#334155]">near Nidamanuru</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onQuickAsk ? onQuickAsk('Book a trusted technician for today') : onOpen()
              }
              className="mr-auto block max-w-[85%] rounded-2xl border border-[#0B1830]/12 bg-white px-3.5 py-2 text-left text-xs shadow-sm transition hover:-translate-y-0.5 hover:border-[#2563EB]/45 cursor-pointer"
            >
              <span className="text-[#334155]">Book a trusted technician for </span>
              <span className="font-bold text-[#2563EB]">today...</span>
            </button>
          </div>

          {/* Bottom "Ask me anything!" Input Pill + Voice Mic + Circular Ask Dora Orb */}
          <form onSubmit={handleSubmit} className="px-3 pb-3 pt-1">
            <div className="flex items-center gap-1.5 rounded-2xl border-2 border-[#0B1830] bg-white p-1.5 pl-3 shadow-md">
              <input
                type="text"
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Ask me anything!"
                className="min-w-0 flex-1 bg-transparent text-xs font-medium text-[#334155] placeholder:text-[#64748B] outline-none"
              />
              <button
                type="button"
                onClick={() => (onVoiceAsk ? onVoiceAsk() : onOpen())}
                title="Voice input (EN / TE / HI)"
                aria-label="Ask Dora with voice"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F5F8FC] text-[#0B1830] hover:bg-[#2563EB] hover:text-white transition cursor-pointer"
              >
                <Mic size={14} />
              </button>
              <button
                type="submit"
                aria-label="Ask Dora AI"
                className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-full bg-gradient-to-br from-[#0B1830] via-[#142C50] to-[#2563EB] text-[9px] font-bold leading-tight text-white shadow-sm hover:scale-105 transition cursor-pointer"
              >
                <Sparkles size={10} className="text-[#EAF3FF]" />
                <span>Dora</span>
              </button>
            </div>
          </form>
        </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setExpandedCard(true)}
          aria-label="Ask Dora AI"
          className="pointer-events-auto group flex h-14 w-14 sm:h-16 sm:w-16 flex-col items-center justify-center rounded-full border-2 border-[#EAF3FF] bg-gradient-to-br from-[#0B1830] via-[#142C50] to-[#2563EB] text-white shadow-[0_16px_34px_-10px_rgba(11, 24, 48,0.6)] transition-transform duration-200 hover:scale-105 cursor-pointer"
        >
          <Sparkles size={15} className="text-[#EAF3FF] mb-0.5 transition-transform group-hover:rotate-12" />
          <span className="text-[9px] sm:text-[10px] font-extrabold tracking-tight leading-none">Ask Dora</span>
        </button>
      )}
    </div>
  );
}
