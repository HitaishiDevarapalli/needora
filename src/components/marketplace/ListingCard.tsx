"use client";
import GoldBadge from '@/components/GoldBadge';
import { percentOff } from '@/lib/offer';
import { cleanSlug } from '@/lib/urls';
import { useState } from 'react';
import Link from 'next/link';
import SaveHeart from '@/components/SaveHeart';
import {
  ArrowUpRight,
  MapPin,
  ShieldCheck,
  Plus,
  Check,
  Loader2,
  Store,
  Wrench,
  Package,
  Star,
} from 'lucide-react';

export type ListingKind = 'shops' | 'products' | 'services';

export default function ListingCard({
  item,
  kind,
  highlighted = false,
  onHover,
}: {
  item: Record<string, any>;
  kind: ListingKind;
  highlighted?: boolean;
  onHover?: (item: Record<string, any>) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState('');

  const href =
    kind === 'products'
      ? '/products/' + cleanSlug(item.slug || item.id)
      : kind === 'services'
        ? '/services/' + cleanSlug(item.slug || item.id)
        : '/shops/' + cleanSlug(item.slug || item.id);

  const image = item.image || item.coverImage;
  const Icon = kind === 'shops' ? Store : kind === 'products' ? Package : Wrench;

  const add = async () => {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add', productId: item.id, quantity: 1 }),
      });
      const data = await response.json();
      if (response.status === 401) {
        window.location.assign('/login?next=' + encodeURIComponent(href));
        return;
      }
      if (!response.ok) throw new Error(data.error || 'Unable to add this item.');
      setAdded(true);
      window.dispatchEvent(new Event('needora_cart_update'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update your bag.');
    } finally {
      setBusy(false);
    }
  };

  const priceVal = Number(item.price);
  const originalVal = Number(item.originalPrice);
  const servicePriceVal = Number(item.priceRange);
  const off = kind === 'shops' ? 0 : percentOff(kind === 'services' ? servicePriceVal : priceVal, originalVal);

  return (
    <article
      className={`listing-card relative transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
        highlighted ? 'ring-2 ring-[#0B7268] border-[#0B7268]' : ''
      }`}
      onMouseEnter={() => onHover?.(item)}
      onFocus={() => onHover?.(item)}
      onClickCapture={(event) => {
        if (!(event.target as Element).closest('a')) return;
        try {
          const key = 'needora_recent_' + kind;
          const ids: string[] = JSON.parse(sessionStorage.getItem(key) || '[]');
          sessionStorage.setItem(
            key,
            JSON.stringify([item.id, ...ids.filter((id) => id !== item.id)].slice(0, 8))
          );
        } catch {
          // Browsing also works without storage.
        }
      }}
    >
      <Link
        href={href}
        className={'listing-image ' + (!image ? 'listing-image-empty' : '')}
        aria-label={'View ' + item.name}
      >
        {image ? (
          <img src={image} alt={item.name} loading="lazy" />
        ) : (
          <div>
            <Icon size={40} strokeWidth={1} />
            <span>
              {kind === 'shops' ? 'LOCAL STORE' : kind === 'services' ? 'LOCAL EXPERT' : 'LOCAL FIND'}
            </span>
          </div>
        )}
        <span className="listing-category">
          {item.category || (kind === 'services' ? 'Local service' : 'Local discovery')}
        </span>
        {kind === 'products' && item.availabilityStatus && item.availabilityStatus !== 'available' && <span className="sold-out">Out of stock</span>}
        {item.goldBadge ? <GoldBadge className="absolute bottom-3 left-3 shadow-md" /> : item.verified && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full border border-[#1FB592]/35 bg-[#062B2A]/90 px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#F5F8F6] shadow-md backdrop-blur-xs">
            <ShieldCheck size={12} className="text-[#1FB592]" /> Verified
          </span>
        )}
        {Number(item.rating) > 0 && (
          <span className="absolute bottom-3 right-12 inline-flex items-center gap-1 rounded-full bg-[#062B2A]/85 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
            <Star size={10} className="fill-[#1FB592] text-[#1FB592]" />
            {Number(item.rating).toFixed(1)}
          </span>
        )}
        <span className="listing-image-arrow">
          <ArrowUpRight size={18} />
        </span>
      </Link>

      <SaveHeart kind={kind === 'products' ? 'product' : kind === 'services' ? 'service' : 'retailer'} id={item.id} name={item.name} />

      <div className="listing-details">
        <div className="listing-meta">
          {kind === 'shops' ? (
            <>
              <ShieldCheck size={13} className="text-[#0B7268]" />{' '}
              {item.city || item.address || 'Local Area'}
            </>
          ) : kind === 'services' ? (
            <>
              <Wrench size={13} className="text-[#0B7268]" />{' '}
              {[item.providerName || item.businessName, item.city].filter(Boolean).join(' · ') ||
                'Verified Service'}
            </>
          ) : (
            <>
              <Store size={13} className="text-[#0B7268]" />{' '}
              {[item.shopName, item.shopCity].filter(Boolean).join(' · ') || 'Local Retailer'}
            </>
          )}
        </div>

        <Link href={href}>
          <h3>{item.name}</h3>
        </Link>

        <p>
          {item.description ||
            (kind === 'shops'
              ? item.address
              : 'Explore this listing and connect directly with a local business.')}
        </p>

        <div className="listing-bottom">
          {kind === 'products' ? (
            <>
              <div>
                {Number.isFinite(priceVal) && priceVal > 0 ? (
                  <>
                    <strong>₹{priceVal.toLocaleString('en-IN')}</strong>
                    {Number.isFinite(originalVal) && originalVal > priceVal && (
                      <del>₹{originalVal.toLocaleString('en-IN')}</del>
                    )}
                    {off > 0 && <span className="offer-tag">{off}% off</span>}
                  </>
                ) : (
                  <strong className="text-sm font-semibold text-[#2C4643]">Price in store</strong>
                )}
              </div>
              <button
                className="listing-cart"
                aria-label={added ? 'Added to bag' : 'Add ' + item.name + ' to bag'}
                disabled={busy || item.availabilityStatus !== 'available'}
                onClick={() => void add()}
              >
                {busy ? (
                  <Loader2 className="animate-spin" size={17} />
                ) : added ? (
                  <Check size={17} />
                ) : (
                  <Plus size={19} />
                )}
              </button>
            </>
          ) : kind === 'services' ? (
            <>
              <div>
                {Number.isFinite(servicePriceVal) && servicePriceVal > 0 ? (
                  <>
                    <strong>₹{servicePriceVal.toLocaleString('en-IN')}</strong>
                    {off > 0 && <><del>₹{originalVal.toLocaleString('en-IN')}</del><span className="offer-tag">{off}% off</span></>}
                    <small>inspection visit</small>
                  </>
                ) : (
                  <small>Rate card on profile</small>
                )}
              </div>
              <Link href={href} className="listing-action">
                Book a visit <ArrowUpRight size={16} />
              </Link>
            </>
          ) : (
            <>
              <span>
                <MapPin size={13} className="text-[#1FB592]" />
                {item.city || 'Nearby'}
              </span>
              <Link href={href} className="listing-action">
                Visit store <ArrowUpRight size={16} />
              </Link>
            </>
          )}
        </div>

        {error && (
          <p role="alert" className="listing-error">
            {error}
          </p>
        )}
      </div>
    </article>
  );
}
