'use client';

import { percentOff } from '@/lib/offer';
import GoldBadge from '@/components/GoldBadge';
import { cleanSlug } from '@/lib/urls';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BadgeCheck, Clock, Heart, MapPin, MessageCircle, MessageSquare, Navigation, Phone, Check, Clapperboard, Grid3x3, Images, Info, ScrollText, Share2, Star, Wrench } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BookingModal from '@/components/BookingModal';
import GoogleMapsView from '@/components/maps/GoogleMapsView';
import ListingReviews from '@/components/ListingReviews';
import PhotoGrid, { PhotoViewer } from '@/components/PhotoViewer';
import StoryRing from '@/components/stories/StoryRing';
import StoryViewer, { seenStories, type Story } from '@/components/stories/StoryViewer';
import PriceCardView from '@/components/PriceCardView';
import { CARD_NAME, type PriceCard } from '@/lib/priceCard';
import { fullAddress } from '@/lib/fullAddress';
import { useSaved } from '@/hooks/useSaved';
import ReelGrid from '@/components/reels/ReelGrid';
import ReelViewer from '@/components/reels/ReelViewer';
import { LOCAL_ICON, matchCategory } from '@/components/home/categories';
import styles from '@/components/Storefront.module.css';
import {
  noteSaved,
  getCurrentUser,
  StoredBusiness,
  StoredVideo,
} from '@/lib/storage';

interface StoreProductPreview {
  id: string;
  slug?: string | null;
  name: string;
  indicativePrice?: number | string | null;
  originalPrice?: number | string | null;
  availabilityStatus?: string;
  images?: Array<{ media?: { url?: string | null } | null }>;
}

type DayHours = { isClosed?: boolean; open?: string; close?: string };

/** Monday first, the way opening hours are read. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const rupees = (value: unknown) => '₹' + Number(value).toLocaleString('en-IN');

const allSeen = (stories: Story[]) => { const seen = seenStories(); return stories.every((story) => seen.includes(story.id)); };

export default function BusinessDetails({ businessId }: { businessId: string }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [business, setBusiness] = useState<StoredBusiness | null>(null);
  const [reels, setReels] = useState<StoredVideo[]>([]);
  const [isFollowing, setIsFollowing] = useState(false);
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [openReel, setOpenReel] = useState('');
  const [tab, setTab] = useState<'items' | 'services' | 'card' | 'photos' | 'reels' | 'reviews' | 'about'>('items');
  const [copied, setCopied] = useState(false);
  const [stories, setStories] = useState<Story[]>([]);
  const [storySeen, setStorySeen] = useState(false);
  const [look, setLook] = useState<'story' | 'face' | 'cover' | ''>('');
  const [notice, setNotice] = useState<{ text: string; enquiry?: boolean } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setBusiness(null);

    Promise.all([
      fetch('/api/businesses/' + encodeURIComponent(businessId), { signal: controller.signal }).then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load business.');
        return data.business;
      }),
      fetch('/api/videos?merchantId=' + encodeURIComponent(businessId), { signal: controller.signal }).then((response) =>
        response.json()
      ),
    ])
      .then(([row, videos]) => {
        const branch = row.branches?.[0] || {};
        setBusiness({
          ...row,
          category: row.category?.name || (typeof row.category === 'string' ? row.category : '') || row.primary_category || row.primaryCategory || '',
          city: branch.city || row.city || '',
          pincode: branch.pincode || row.pincode || '',
          address: branch.address || row.address_line || '',
          phone: branch.phone || row.contact_phone || '',
          ownerName: '',
          status: 'active',
          latitude: branch.latitude ?? row.latitude ?? undefined,
          longitude: branch.longitude ?? row.longitude ?? undefined,
          logoImage: row.logo || undefined,
          coverImage: row.coverImage || row.cover_image_url || row.logo_url || row.profile_image_url || undefined,
          hours: '',
          followersCount: row.followersCount || 0,
        });
        const clips = videos.previewMode ? [] : videos.data || [];
        setReels(clips);
        // A business with nothing listed yet opens on what it does have.
        if (!row.products?.length && !row.services?.length) setTab(row.cards?.length ? 'card' : row.photos?.length ? 'photos' : clips.length ? 'reels' : 'about');
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Unable to load business.');
        }
      });

    return () => controller.abort();
  }, [businessId]);

  useEffect(() => {
    const loadIdentity = () => {
      const user = getCurrentUser();
      setIsFollowing(Boolean(user?.following.includes(businessId)));
    };

    loadIdentity();
    window.addEventListener('needora_storage_update', loadIdentity);
    return () => window.removeEventListener('needora_storage_update', loadIdentity);
  }, [businessId]);

  // A shop that also takes bookings can have stories under either record.
  const storyIds = [business?.id, (business as { providerId?: string } | null)?.providerId].filter(Boolean).join('&of=');
  useEffect(() => {
    if (!storyIds) return;
    const controller = new AbortController();
    fetch('/api/stories?of=' + storyIds, { signal: controller.signal }).then((response) => (response.ok ? response.json() : null)).then((data) => {
      if (!data) return;
      setStories(data.stories || []);
      setStorySeen(allSeen(data.stories || []));
    }).catch(() => undefined);
    return () => controller.abort();
  }, [storyIds]);

  const [isSaved, toggleSaved] = useSaved((business as { kind?: string } | null)?.kind === 'service' ? 'provider' : 'retailer', business?.id || businessId);

  if (!business) {
    return (
      <div className="premium-site min-h-screen bg-white flex flex-col">
        <Header />
        <main className={styles.main}>
          {error ? <p role="alert" className={styles.error}>{error}</p> : <p role="status" className={styles.kind}>Loading shop…</p>}
        </main>
        <Footer />
      </div>
    );
  }

  const handleFollow = async () => {
    try {
      const res = await fetch('/api/account/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'follow', entityType: 'retailer', entityId: business.id, value: !isFollowing }),
      });
      if (res.ok) {
        const next = !isFollowing;
        setIsFollowing(next);
        noteSaved('following', business.id, next);
        setBusiness((prev) =>
          prev ? { ...prev, followersCount: Math.max(0, (prev.followersCount || 0) + (next ? 1 : -1)) } : null
        );
        setNotice({ text: next ? `You are following ${business.name}.` : `You stopped following ${business.name}.` });
      } else if (res.status === 401) {
        router.push('/login?next=' + encodeURIComponent(window.location.pathname));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to follow retailer.');
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: `${business.name} on Needora`,
          text: `Discover ${business.name} - ${business.category} in ${business.city}.`,
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const CoverIcon = matchCategory(business.category)?.icon || LOCAL_ICON;
  const facePicture = (business as { logoImage?: string }).logoImage || business.coverImage;
  const record = business as StoredBusiness & {
    products?: StoreProductPreview[];
    latitude?: number;
    longitude?: number;
    businessHours?: Record<string, DayHours | null> | null;
    temporarilyClosed?: boolean;
    logoImage?: string;
    kind?: 'service';
    workingHours?: string;
    /** Set when a shop also offers services under the same name. */
    providerId?: string;
    areas?: string[];
    photos?: string[];
    cards?: PriceCard[];
    services?: { id: string; slug?: string; name: string; price: number | null; was?: number; image?: string | null }[];
  };
  const service = record.kind === 'service';
  const cards = record.cards || [];
  const photos = record.photos || [];
  const serviceItems = (record.services || []).map((row) => ({ id: row.id, href: '/services/' + cleanSlug(row.slug || row.id), name: row.name, price: Number(row.price), was: Number(row.was) || 0, image: row.image, available: true }));
  const productItems = (record.products || []).map((row) => ({
        id: row.id, href: '/products/' + cleanSlug(row.slug || row.id), name: row.name, price: Number(row.indicativePrice), was: Number(row.originalPrice),
        image: row.images?.[0]?.media?.url, available: !row.availabilityStatus || row.availabilityStatus === 'available',
      }));
  // A salon can sell products and take bookings: each gets its own tab. Everyone else sees only theirs.
  const sells = !service && (productItems.length > 0 || !serviceItems.length);
  const serves = service || serviceItems.length > 0;
  const items = tab === 'services' || !sells ? serviceItems : productItems;
  const address = fullAddress(business.address, business.city, business.pincode);
  const phoneDigits = (business.phone || '').replace(/[^0-9]/g, '').slice(-10);
  const hasPin = record.latitude != null && record.longitude != null;
  const directions = 'https://www.google.com/maps/dir/?api=1&destination=' +
    encodeURIComponent(hasPin ? `${record.latitude},${record.longitude}` : `${business.name}, ${address}`);

  const today = DAY_NAMES.indexOf(new Date().toLocaleDateString('en-US', { weekday: 'long', timeZone: 'Asia/Kolkata' }));
  const week = WEEK.flatMap((day) => {
    const hours = record.businessHours?.[String(day)];
    return hours ? [{ day, text: hours.isClosed ? 'Closed' : `${hours.open} – ${hours.close}` }] : [];
  });
  const todayHours = record.temporarilyClosed ? 'Temporarily closed' : week.find((row) => row.day === today)?.text;
  const hoursLine = service ? record.workingHours : todayHours && (record.temporarilyClosed ? todayHours : `Today: ${todayHours}`);
  const tabs = [
    ...(sells ? [{ id: 'items', label: 'Products', icon: Grid3x3 } as const] : []),
    ...(serves ? [{ id: sells ? 'services' : 'items', label: 'Services', icon: Wrench } as const] : []),
    ...(cards.length ? [{ id: 'card', label: CARD_NAME[cards[0].kind], icon: ScrollText } as const] : []),
    ...(photos.length ? [{ id: 'photos', label: 'Photos', icon: Images } as const] : []),
    { id: 'reels', label: 'Reels', icon: Clapperboard },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'about', label: 'About', icon: Info },
  ] as const;

  return (
    <div className="premium-site min-h-screen bg-white flex flex-col">
      <Header />
      <main className={styles.main}>
        <nav className={styles.crumbs} aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <Link href={service ? '/services' : '/shops'}>{service ? 'Services' : 'Shops'}</Link><span aria-hidden="true">/</span>
          <span aria-current="page">{business.name}</span>
        </nav>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        {notice && (
          <p role="status" className={styles.notice}>
            {notice.text} {notice.enquiry && <Link href="/enquiries">See my enquiries</Link>}
          </p>
        )}

        <section className={styles.profile}>
          {business.coverImage
            ? <button type="button" className={styles.opens} aria-label="Open the cover picture" onClick={() => setLook('cover')}><img src={business.coverImage} alt="" className={styles.banner} /></button>
            : <div className={styles.banner} data-empty aria-hidden="true"><CoverIcon strokeWidth={1.1} /><CoverIcon strokeWidth={1.1} /><CoverIcon strokeWidth={1.1} /></div>}
          <div className={styles.head}>
            {facePicture || stories.length > 0 ? (
              <button type="button" className={styles.opens} data-story={stories.length > 0 || undefined} aria-label={stories.length ? `Watch the story from ${business.name}` : 'Open the profile picture'} onClick={() => setLook(stories.length ? 'story' : 'face')}>
                {facePicture ? <img src={facePicture} alt="" className={styles.face} /> : <span className={styles.face}>{business.name.slice(0, 1).toUpperCase()}</span>}
                {stories.length > 0 && <StoryRing count={stories.length} seen={storySeen} />}
              </button>
            ) : <span className={styles.face} aria-hidden="true">{business.name.slice(0, 1).toUpperCase()}</span>}
            <div className={styles.who}>
              <h1>{business.name} {business.verified && <BadgeCheck className={styles.tick} role="img" aria-label="Verified" />} {business.goldBadge && <GoldBadge level={business.goldBadge} />}</h1>
              {business.category && <p className={styles.kind}>{business.category}</p>}
            </div>
            <ul className={styles.counts}>
              {sells && <li><strong>{productItems.length}</strong> products</li>}
              {serves && <li><strong>{serviceItems.length}</strong> services</li>}
              <li><strong>{reels.length}</strong> reels</li>
              {!service && <li><strong>{business.followersCount}</strong> {business.followersCount === 1 ? 'follower' : 'followers'}</li>}
            </ul>
          </div>

          <div className={styles.bio}>
            {business.description && <p>{business.description}</p>}
            <ul className={styles.facts}>
              {address && <li><MapPin aria-hidden="true" />{address}</li>}
              {hoursLine && <li><Clock aria-hidden="true" />{hoursLine}</li>}
            </ul>
          </div>

          <div className={`${styles.actions} ${service ? styles.pairs : ''}`}>
            <button type="button" className={`${styles.btn} ${styles.primary}`} onClick={() => setEnquiryModalOpen(true)}><MessageSquare aria-hidden="true" /> Send enquiry</button>
            {!service && (
              <button type="button" aria-pressed={isFollowing} className={styles.btn} onClick={handleFollow}>{isFollowing && <Check aria-hidden="true" />} {isFollowing ? 'Following' : 'Follow'}</button>
            )}
            {business.phone && <a className={styles.btn} href={`tel:${business.phone}`}><Phone aria-hidden="true" /> Call</a>}
            {phoneDigits && (
              <a
                className={styles.btn}
                target="_blank"
                rel="noopener noreferrer"
                href={`https://wa.me/91${phoneDigits}?text=${encodeURIComponent(`Hi ${business.name}, I found you on Needora and would like to ask about your ${service ? 'services' : 'products'}.`)}`}
              >
                <MessageCircle aria-hidden="true" /> WhatsApp
              </a>
            )}
            {!service && <a className={styles.btn} href={directions} target="_blank" rel="noopener noreferrer"><Navigation aria-hidden="true" /> Directions</a>}
            <button type="button" className={`${styles.btn} ${styles.icon}`} aria-pressed={isSaved} aria-label={isSaved ? 'Saved' : 'Save'} title={isSaved ? 'Saved' : 'Save'} onClick={() => void toggleSaved()}><Heart aria-hidden="true" fill={isSaved ? 'currentColor' : 'none'} /></button>
            <button type="button" className={`${styles.btn} ${styles.icon}`} aria-label="Share" title="Share" onClick={handleShare}>{copied ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}</button>
          </div>
        </section>

        {look === 'story' && <StoryViewer stories={stories} name={business.name} face={facePicture} onClose={() => { setLook(''); setStorySeen(allSeen(stories)); }} />}
        {(look === 'face' || look === 'cover') && <PhotoViewer photos={[look === 'face' ? facePicture! : business.coverImage!]} name={business.name} onClose={() => setLook('')} />}

        <div className={styles.nav} role="tablist" aria-label={business.name}>
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls="shop-panel" onClick={() => setTab(id)}><Icon aria-hidden="true" /> {label}</button>
          ))}
        </div>

        <div id="shop-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className={styles.panel}>
          {(tab === 'items' || tab === 'services') && (items.length ? (
            <div className={styles.products}>
              {items.map((item) => (
                <Link key={item.id} href={item.href}>
                  {item.image ? <img loading="lazy" decoding="async" src={item.image} alt="" /> : <span className={styles.noProduct}>{items === serviceItems && <Wrench aria-hidden="true" />}</span>}
                  {!item.available && <span className="sold-out">Out of stock</span>}
                  <h3>{item.name}</h3>
                  {item.price > 0 && <p className={styles.price}>{rupees(item.price)}{item.was > item.price && <del>{rupees(item.was)}</del>}{items === serviceItems && <small> starting price</small>}</p>}
                  {percentOff(item.price, item.was) > 0 && <p className="text-sm font-bold text-[#0B7268]">{percentOff(item.price, item.was)}% off</p>}
                </Link>
              ))}
            </div>
          ) : <p className={styles.none}>No {items === serviceItems ? 'services' : 'products'} listed yet.</p>)}

          {tab === 'card' && <div className="space-y-12">{cards.map((card, index) => <PriceCardView key={index} card={card} name={business.name} />)}</div>}
          {tab === 'photos' && <PhotoGrid photos={photos} name={business.name} />}

          {tab === 'reels' && (reels.length ? <ReelGrid reels={reels} tight onOpen={setOpenReel} /> : <p className={styles.none}>No reels yet.</p>)}

          {tab === 'reviews' && <ListingReviews kind={service ? 'provider' : 'retailer'} entityId={business.id} />}
          {tab === 'reviews' && record.providerId && <div className="mt-10"><h2>Service reviews</h2><ListingReviews kind="provider" entityId={record.providerId} /></div>}

          {tab === 'about' && (
            <div className={styles.two}>
              <div>
                <h2>About</h2>
                <p className={styles.text}>{business.description || `${business.name} has not added a description yet.`}</p>
                <dl className={`${styles.rows} mt-6`}>
                  {business.phone && <div><dt>Phone</dt><dd><a href={`tel:${business.phone}`}>{business.phone}</a></dd></div>}
                  {address && <div><dt>Address</dt><dd>{address}</dd></div>}
                  {service && record.workingHours && <div><dt>Hours</dt><dd>{record.workingHours}</dd></div>}
                  {service && Boolean(record.areas?.length) && <div><dt>Areas served</dt><dd>{record.areas!.join(', ')}</dd></div>}
                </dl>
                {week.length > 0 && (
                  <>
                    <h2 className="mt-9">Opening hours</h2>
                    <dl className={styles.rows}>
                      {week.map((row) => (
                        <div key={row.day} className={row.day === today ? styles.today : undefined}>
                          <dt>{DAY_NAMES[row.day]}{row.day === today && ' (today)'}</dt><dd>{row.text}</dd>
                        </div>
                      ))}
                    </dl>
                  </>
                )}
              </div>
              {hasPin && (
                <div>
                  <h2>Location</h2>
                  <GoogleMapsView
                    mode="directory"
                    heightClass="h-80"
                    markers={[{
                      id: business.id, name: business.name, category: business.category, address: business.address, city: business.city,
                      latitude: Number(record.latitude), longitude: Number(record.longitude), businessType: 'retailer', verified: business.verified,
                    }]}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {openReel && <ReelViewer reels={reels} startId={openReel} onClose={() => setOpenReel('')} />}

      <BookingModal
        isOpen={enquiryModalOpen}
        businessId={business.id}
        businessName={business.name}
        category={business.category}
        onClose={() => setEnquiryModalOpen(false)}
        onOrderPlaced={() => {
          setEnquiryModalOpen(false);
          setNotice({ text: `Your enquiry to ${business.name} was sent.`, enquiry: true });
        }}
      />
      <Footer />
    </div>
  );
}
