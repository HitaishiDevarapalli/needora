import type { ReactNode } from 'react';
import Link from 'next/link';
import { Mail, type LucideIcon } from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import styles from './PolicyPage.module.css';

const PAGES = [['/privacy', 'Privacy'], ['/terms', 'Terms'], ['/refund-policy', 'Refunds']] as const;
export type PolicySection = { id: string; title: string; body: ReactNode };

/** The look of the privacy, terms and refund pages: the short answer first, then every part with a list to jump from. */
export default function PolicyPage({ path, title, intro, updated, short, sections }: {
  path: (typeof PAGES)[number][0]; title: string; intro: string; updated: string;
  short: Array<{ icon: LucideIcon; title: string; text: string }>; sections: PolicySection[];
}) {
  return (
    <div className={styles.page}>
      <Header />
      <main>
        <section className={styles.head}>
          <div className={styles.inner}>
            <nav aria-label="Policies">{PAGES.map(([href, name]) => <Link key={href} href={href} aria-current={href === path ? 'page' : undefined}>{name}</Link>)}</nav>
            <h1>{title}</h1>
            <p>{intro}</p>
            <small>Updated {updated}</small>
          </div>
        </section>
        <div className={styles.inner}>
          <ul className={styles.short}>
            {short.map(({ icon: Icon, title: name, text }, index) => <li key={name} style={{ '--n': index } as React.CSSProperties}><Icon aria-hidden="true" strokeWidth={1.7} /><h2>{name}</h2><p>{text}</p></li>)}
          </ul>
          <div className={styles.body}>
            <nav aria-label="On this page" className={styles.list}>
              <h2>On this page</h2>
              <ol>{sections.map((section) => <li key={section.id}><a href={`#${section.id}`}>{section.title}</a></li>)}</ol>
            </nav>
            <div className={styles.parts}>
              {sections.map((section) => <section key={section.id} id={section.id}><h2>{section.title}</h2>{section.body}</section>)}
              <p className={styles.ask}><Mail aria-hidden="true" /><span><strong>Still have a question?</strong> Write to <a href="mailto:support@needora.in">support@needora.in</a> or use the <Link href="/contact">contact page</Link>.</span></p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
