'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Instagram,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Play,
  ShoppingBag,
  Store,
  UserRound,
  Wrench,
  MessageCircle,
} from 'lucide-react';
import NeedoraLogo from './NeedoraLogo';
import styles from './Footer.module.css';

const mapUrl = 'https://www.openstreetmap.org/search?query=Nidamanuru%2C%20Vijayawada';
const mapEmbedUrl =
  'https://www.openstreetmap.org/export/embed.html?bbox=80.62%2C16.48%2C80.73%2C16.56&layer=mapnik&marker=16.515%2C80.675';

export default function Footer() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [contactStatus, setContactStatus] = useState('');

  const subscribe = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to subscribe.');
      setSaved(true);
      setEmail('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const sendContactEmail = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get('name') || '').trim();
    const emailAddress = String(formData.get('email') || '').trim();
    const phone = String(formData.get('phone') || '').trim();
    const message = String(formData.get('message') || '').trim();
    const subject = encodeURIComponent(`Needora website enquiry from ${name}`);
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${emailAddress}\nPhone: ${phone}\n\nMessage:\n${message || 'No message provided.'}`
    );
    window.location.href = `mailto:support@needora.in?subject=${subject}&body=${body}`;
    setContactStatus('Your email app should open with your enquiry. If it does not, email support@needora.in.');
  };

  return (
    <footer className={`${styles.footer} premium-footer !pb-0 overflow-hidden`}>
      <section className={styles.contactSection} aria-labelledby="needora-contact-title">
        <div className={styles.contactIntro}>
          <Link href="/" aria-label="Needora home" className={styles.contactLogo}>
            <NeedoraLogo variant="horizontal" size="lg" />
          </Link>
          <h2>Discover. Explore. <em>Experience.</em></h2>
          <p>Your local world, now at your fingertips.</p>
          <div className={styles.contactShortcuts} aria-label="Explore Needora">
            <Link href="/shops" aria-label="Browse local shops"><Store size={20} /></Link>
            <Link href="/products" aria-label="Browse products"><ShoppingBag size={20} /></Link>
            <Link href="/services" aria-label="Browse services"><Wrench size={20} /></Link>
            <Link href="/reels" aria-label="Watch local reels"><Play size={20} /></Link>
          </div>
        </div>

        <div className={styles.mapCard}>
          <div className={styles.mapCanvas}>
            <iframe
              src={mapEmbedUrl}
              title="Map of Nidamanuru, Vijayawada"
              loading="lazy"
            />
            <a href={mapUrl} target="_blank" rel="noreferrer" className={styles.mapButton}>
              Open in Maps <MapPin size={15} />
            </a>
          </div>
          <a href={mapUrl} target="_blank" rel="noreferrer" className={styles.mapCaption}>
            <span><MapPin size={15} /> Nidamanuru, Vijayawada</span>
            <span>View map <ArrowRight size={14} /></span>
          </a>
        </div>

        <div className={styles.enquiryCard}>
          <span className={styles.eyebrow}>WE’RE HERE TO HELP</span>
          <h2 id="needora-contact-title">Send <em>Enquiry</em></h2>
          <p>We’d love to hear from you.</p>
          <form onSubmit={sendContactEmail} className={styles.enquiryForm}>
            <label>
              <span><UserRound size={17} /> <span className={styles.srOnly}>Your full name</span></span>
              <input name="name" autoComplete="name" placeholder="Your Full Name *" required minLength={2} maxLength={100} />
            </label>
            <label>
              <span><Mail size={17} /> <span className={styles.srOnly}>Your email</span></span>
              <input name="email" type="email" autoComplete="email" placeholder="Your Email *" required maxLength={254} />
            </label>
            <label>
              <span><Phone size={17} /> <span className={styles.srOnly}>Phone number</span></span>
              <input name="phone" type="tel" autoComplete="tel" placeholder="Phone Number *" required minLength={8} maxLength={20} />
            </label>
            <label className={styles.messageField}>
              <span><MessageCircle size={17} /> <span className={styles.srOnly}>Your message</span></span>
              <textarea name="message" placeholder="Your Message (optional)" maxLength={2000} rows={3} />
            </label>
            <button type="submit">Send Message <ArrowRight size={18} /></button>
            {contactStatus && <p role="status" className={styles.contactStatus}>{contactStatus}</p>}
          </form>
        </div>
      </section>

      <div className={`${styles.footerContent} premium-container`}>
        <div className={styles.footerGrid}>
          <div className={styles.brandColumn}>
            <Link href="/" aria-label="Needora home">
              <NeedoraLogo variant="horizontal" />
            </Link>
            <p>Find shops, products and trusted services in your neighbourhood.</p>
            <div className={styles.socialLinks} aria-label="Needora social links">
              <a href="https://www.instagram.com/needora.in" target="_blank" rel="noreferrer" aria-label="Needora on Instagram"><Instagram size={17} /></a>
              <a href="mailto:support@needora.in" aria-label="Email Needora"><Mail size={17} /></a>
              <a href={mapUrl} target="_blank" rel="noreferrer" aria-label="Needora map"><MapPin size={17} /></a>
            </div>
          </div>
          <div>
            <h3>Quick Links</h3>
            <nav aria-label="Quick links">
              <Link href="/">Home</Link>
              <Link href="/about">About Needora</Link>
              <Link href="/categories">Categories</Link>
              <Link href="/profile/help">Contact us</Link>
            </nav>
          </div>
          <div>
            <h3>Explore</h3>
            <nav aria-label="Explore Needora">
              <Link href="/shops">Local shops</Link>
              <Link href="/products">Products</Link>
              <Link href="/services">Services</Link>
              <Link href="/reels">Local reels</Link>
            </nav>
          </div>
          <div>
            <h3>Partners</h3>
            <nav aria-label="Needora partners">
              <Link href="/profile/become-merchant">List your business</Link>
              <Link href="/retailer">Retailer portal</Link>
              <Link href="/service-partner">Service partner portal</Link>
              <Link href="/offers">Local offers</Link>
            </nav>
          </div>
          <div className={styles.newsletter}>
            <h3>The good things, in your inbox.</h3>
            <p>Neighbourhood arrivals, local stories and member offers.</p>
            {saved ? (
              <p role="status" className={styles.saved}><Check size={16} /> You’re on the list. Thank you.</p>
            ) : (
              <form onSubmit={subscribe}>
                <input
                  type="email"
                  required
                  aria-label="Newsletter email address"
                  placeholder="Your email address"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                <button disabled={busy} aria-label="Subscribe to the newsletter">
                  {busy ? <Loader2 size={17} className="animate-spin" /> : <ArrowRight size={19} />}
                </button>
              </form>
            )}
            {error && <p role="alert">{error}</p>}
          </div>
        </div>
        <div className={styles.footerBottom}>
          <span>© {new Date().getFullYear()} Needora. Crafted for local commerce.</span>
          <div>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <a href="mailto:support@needora.in">support@needora.in</a>
            <a href={mapUrl} target="_blank" rel="noreferrer">Vijayawada, Andhra Pradesh</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
