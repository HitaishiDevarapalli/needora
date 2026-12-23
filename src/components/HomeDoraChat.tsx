'use client';

import { type FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, LoaderCircle, Play, Sparkles } from 'lucide-react';
import { getStoredCity } from '@/lib/preferences';
import styles from './HomeDoraChat.module.css';

type HomeReel = {
  id: string;
  title: string;
  caption?: string;
  merchantName: string;
  category: string;
  reelType: string;
  videoUrl: string;
  thumbnailUrl: string;
};

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  reels?: HomeReel[];
  reelNote?: string;
};

const suggestedQuestions = [
  'What services are available?',
  'Show me product videos',
  'Find local shops',
];

function getReelType(query: string): 'service' | 'product' | 'shop' | null {
  if (/\b(service|services|repair|repairs|plumb|electric|clean|salon|beauty|ac\b|technician|book)\b/i.test(query)) {
    return 'service';
  }
  if (/\b(product|products|buy|shopping|item|items)\b/i.test(query)) return 'product';
  if (/\b(shop|shops|store|stores|merchant|business)\b/i.test(query)) return 'shop';
  return null;
}

function getLanguage(message: string): 'en' | 'te' | 'hi' {
  if (/[\u0C00-\u0C7F]/.test(message)) return 'te';
  if (/[\u0900-\u097F]/.test(message)) return 'hi';
  return 'en';
}

function formatReply(text: string): string {
  const formatted: string[] = [];
  let readingTable = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^\s*\|.*\|\s*$/.test(line)) {
      readingTable = true;
      const cells = line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());
      if (cells.every((cell) => /^:?-{3,}:?$/.test(cell))) continue;
      if (cells[0] && /category|name|item|service|product|rank|type|title|price/i.test(cells[0])) continue;
      formatted.push(`• ${cells[0]}: ${cells.slice(1).join(' — ')}`.replace(/\*\*/g, '').replace(/`/g, ''));
      continue;
    }
    if (readingTable && !line.trim()) {
      readingTable = false;
      formatted.push('');
      continue;
    }
    formatted.push(line.replace(/^#{1,6}\s*/, '').replace(/\*\*(.*?)\*\*/g, '$1').replace(/`([^`]*)`/g, '$1'));
  }
  return formatted.join('\n').trim();
}

export default function HomeDoraChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [playingReelId, setPlayingReelId] = useState<string | null>(null);
  const [failedReelIds, setFailedReelIds] = useState<string[]>([]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, isLoading]);

  const sendMessage = async (question = input) => {
    const text = question.trim();
    if (!text || isLoading) return;

    const previousMessages = messages;
    setInput('');
    setError('');
    setIsLoading(true);
    setMessages((current) => [
      ...current,
      { id: `user-${Date.now()}`, role: 'user', content: text },
    ]);

    try {
      const history = previousMessages.slice(-10).map((message) => ({
        role: message.role,
        content: message.content.slice(0, 1200),
      }));
      const language = getLanguage(text);
      const chatRequest = fetch('/api/dora/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          language,
          city: getStoredCity(),
          history,
        }),
      });

      const reelType = getReelType(text);
      const reelRequest = reelType
        ? fetch('/api/videos', { cache: 'no-store' }).then(async (response) => {
            if (!response.ok) throw new Error('Dora replied, but local videos could not be loaded.');
            const body = await response.json();
            if (!Array.isArray(body.data)) throw new Error('Dora replied, but local videos could not be loaded.');
            return (body.data as HomeReel[]).filter((reel) => reel.reelType === reelType).slice(0, 8);
          })
        : Promise.resolve(undefined);

      const [chatResponse, reelResult] = await Promise.allSettled([chatRequest, reelRequest]);
      if (chatResponse.status === 'rejected') throw chatResponse.reason;
      const response = chatResponse.value;
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Dora could not answer right now. Please try again.');
      const reelNote =
        reelResult.status === 'rejected'
          ? reelResult.reason instanceof Error
            ? reelResult.reason.message
            : 'Dora replied, but local videos could not be loaded.'
          : undefined;

      setMessages((current) => [
        ...current,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: body.reply || 'I’m here to help you discover local shops, products, and services.',
          reels: reelResult.status === 'fulfilled' ? reelResult.value : undefined,
          reelNote,
        },
      ]);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Dora could not answer right now.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className={styles.section} aria-labelledby="home-dora-title">
      <div className={`premium-container ${styles.container}`}>
        <div className={styles.intro}>
          <span className={styles.eyebrow}><Sparkles size={15} /> MEET DORA AI</span>
          <h2 id="home-dora-title">Ask your neighbourhood.<br />Get answers you can watch.</h2>
          <p>Ask about local services, products, or shops. Dora answers and brings matching partner videos right here.</p>
        </div>

        <div className={styles.chat} aria-label="Chat with Dora AI">
          <div className={styles.chatHeader}>
            <span className={styles.avatar}><Sparkles size={17} /></span>
            <div><strong>Dora AI</strong><small>Needora local guide</small></div>
            <span className={styles.status}>Ready to help</span>
          </div>

          <div className={styles.transcript} aria-live="polite">
            {!messages.length && (
              <div className={styles.welcome}>
                <span className={styles.welcomeIcon}><Sparkles size={20} /></span>
                <strong>Hi! What are you looking for nearby?</strong>
                <p>Ask me about services and I’ll show you local videos, too.</p>
                <div className={styles.suggestions}>
                  {suggestedQuestions.map((question) => (
                    <button
                      type="button"
                      key={question}
                      disabled={isLoading}
                      onClick={() => void sendMessage(question)}
                    >
                      {question}<ArrowRight size={14} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message) => (
              <article
                className={`${styles.message} ${message.role === 'user' ? styles.userMessage : styles.assistantMessage}`}
                key={message.id}
              >
                {message.role === 'assistant' && <span className={styles.messageLabel}>Dora</span>}
                <p>{formatReply(message.content)}</p>
                {message.reels && (
                  <div className={styles.reelResults}>
                    <div className={styles.reelHeading}>
                      <strong>{message.reels.length ? 'Watch local videos' : 'No matching videos yet'}</strong>
                      {message.reels.length > 0 && <Link href="/videos">View all <ArrowRight size={13} /></Link>}
                    </div>
                    {message.reels.length > 0 && (
                      <div className={styles.reelCarousel}>
                        {message.reels.map((reel) => (
                          <article className={styles.reelCard} key={reel.id}>
                            <div className={styles.videoFrame}>
                              {reel.videoUrl && playingReelId === reel.id && !failedReelIds.includes(reel.id) ? (
                                <video
                                  controls
                                  autoPlay
                                  playsInline
                                  preload="metadata"
                                  poster={reel.thumbnailUrl || undefined}
                                  aria-label={`Video: ${reel.title}`}
                                  onError={() => setFailedReelIds((current) => [...current, reel.id])}
                                >
                                  <source src={reel.videoUrl} />
                                </video>
                              ) : (
                                <button
                                  type="button"
                                  className={styles.videoPreview}
                                  onClick={() => setPlayingReelId(reel.id)}
                                  aria-label={`Play ${reel.title}`}
                                >
                                  {reel.thumbnailUrl && (
                                    <Image src={reel.thumbnailUrl} alt="" fill sizes="166px" unoptimized />
                                  )}
                                  <span className={styles.playButton}><Play size={18} fill="currentColor" /></span>
                                </button>
                              )}
                            </div>
                            <div className={styles.reelInfo}>
                              <strong>{reel.title}</strong>
                              <span>{reel.merchantName}</span>
                              {failedReelIds.includes(reel.id) && (
                                <Link href={`/reels/${reel.id}`}>Open reel</Link>
                              )}
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                    {message.reelNote && <span className={styles.reelError}>{message.reelNote}</span>}
                  </div>
                )}
              </article>
            ))}

            {isLoading && (
              <div className={`${styles.message} ${styles.assistantMessage}`} role="status">
                <span className={styles.messageLabel}>Dora</span>
                <p className={styles.thinking}><LoaderCircle size={16} /> Finding a helpful answer…</p>
              </div>
            )}
            {error && <p className={styles.error} role="alert">{error}</p>}
            <div ref={endRef} />
          </div>

          <form
            className={styles.composer}
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              void sendMessage();
            }}
          >
            <label className="sr-only" htmlFor="home-dora-input">Ask Dora AI</label>
            <input
              id="home-dora-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about services, shops, or products…"
              maxLength={15000}
              disabled={isLoading}
            />
            <button type="submit" aria-label="Send message" disabled={!input.trim() || isLoading}>
              {isLoading ? <LoaderCircle size={18} className={styles.spinner} /> : <ArrowRight size={19} />}
            </button>
          </form>
          <small className={styles.disclaimer}>Dora uses Needora listings and videos shared by local partners.</small>
        </div>
      </div>
    </section>
  );
}
