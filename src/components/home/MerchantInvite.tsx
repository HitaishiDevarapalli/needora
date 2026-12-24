'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { BarChart3, Clapperboard, Inbox, Megaphone, Package, Store } from 'lucide-react';
import { Modal } from '../ui/Controls';
import styles from './Home.module.css';

const Builder = dynamic(() => import('../AiStorefrontThreeSteps'));

const TASKS = [
  [Store, 'Register your business', 'Name, category, hours and your pin on the map.'],
  [Package, 'Showcase products', 'Photos, prices and stock you can change any time.'],
  [Clapperboard, 'Upload reels', 'Thirty seconds of your shop at its best.'],
  [Inbox, 'Receive enquiries', 'Customers reach you directly.'],
  [Megaphone, 'Promote your business', 'Optional paid placement, always labelled.'],
  [BarChart3, 'Manage your presence', 'One workspace for all of it.'],
] as const;

export default function MerchantInvite() {
  const [builder, setBuilder] = useState(false);
  return (
    <section className={styles.merchant} aria-labelledby="merchant-title">
      <div className={`${styles.inner} ${styles.merchantGrid}`}>
        <div>
          <h2 id="merchant-title">Your shop belongs on this hill</h2>
          <p>People nearby are already looking for what you sell. Listing is free.</p>
          <div className={styles.merchantActions}>
            <Link href="/profile/become-merchant">Register your business</Link>
            <button type="button" onClick={() => setBuilder(true)}>Build a storefront page</button>
          </div>
          <img src="/images/categories/local.webp" alt="" width={480} height={480} loading="lazy" />
        </div>
        <ul>
          {TASKS.map(([Icon, title, detail]) => (
            <li key={title}>
              <Icon size={24} strokeWidth={1.75} aria-hidden="true" />
              <h3>{title}</h3>
              <p>{detail}</p>
            </li>
          ))}
        </ul>
      </div>
      {builder && (
        <Modal className="nd-builder" onClose={() => setBuilder(false)} label="Create your Needora page">
          <Builder />
        </Modal>
      )}
    </section>
  );
}
