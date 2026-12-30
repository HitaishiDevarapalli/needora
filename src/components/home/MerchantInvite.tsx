'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { BarChart3, Clapperboard, Inbox, Megaphone, Package, Store } from 'lucide-react';
import { Modal } from '../ui/Controls';
import styles from './Home.module.css';

const Builder = dynamic(() => import('../AiStorefrontThreeSteps'));

const TASKS = [
  [Store, 'Your own business page'],
  [Package, 'Products with prices and stock'],
  [Clapperboard, 'Short videos of your work'],
  [Inbox, 'Enquiries straight from customers'],
  [Megaphone, 'Optional paid promotion'],
  [BarChart3, 'One dashboard for everything'],
] as const;

export default function MerchantInvite() {
  const [builder, setBuilder] = useState(false);
  return (
    <section className={styles.merchant} aria-labelledby="merchant-title">
      <div className={`${styles.inner} ${styles.merchantGrid}`}>
        <div>
          <h2 id="merchant-title">List your shop or service</h2>
          <p>People nearby are already looking for what you sell. Listing is free.</p>
          <div className={styles.merchantActions}>
            <Link href="/profile/become-merchant">Register your business</Link>
            <button type="button" onClick={() => setBuilder(true)}>Build a storefront page</button>
          </div>
          <ul>
            {TASKS.map(([Icon, title]) => (
              <li key={title}><Icon size={20} strokeWidth={1.75} aria-hidden="true" /> {title}</li>
            ))}
          </ul>
        </div>
        <img src="/images/local-market-vendor.webp" alt="A shopkeeper at a spice stall" width={900} height={1247} loading="lazy" />
      </div>
      {builder && (
        <Modal className="nd-builder" onClose={() => setBuilder(false)} label="Create your Needora page">
          <Builder />
        </Modal>
      )}
    </section>
  );
}
