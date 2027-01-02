import Link from 'next/link';
import { MapPin, Search } from 'lucide-react';
import { serviceImage } from '@/lib/catalog/pictures';
import { subcategoriesOf, subcategorySlug } from '@/lib/catalog/subcategories';
import styles from './Home.module.css';

const IDEAS: [category: string, slug: string, about: string][] = [
  ['Hospitals', 'doctors', 'Consultations and check-ups'],
  ['Beauty Parlour', 'bridal-makeup', 'Makeup, hair and draping'],
  ['Education', 'tuition', 'Classes for school subjects'],
  ['Restaurants', 'catering', 'Food for functions and parties'],
  ['Hospitals', 'dentists', 'Cleaning, fillings and braces'],
  ['Flexi Printing', 'flexi-banners', 'Banners for shops and events'],
  ['Beauty Parlour', 'mehendi', 'Designs for weddings and festivals'],
  ['Education', 'driving', 'Car and bike lessons'],
];

/** Kinds of service to look through while few providers have joined. They name no business. */
export default function ServiceIdeas({ area, count }: { area: string; count: number }) {
  return IDEAS.slice(0, count).map(([category, slug, about]) => {
    const service = subcategoriesOf(category).find((row) => row.slug === slug);
    if (!service) return null;
    const href = `/categories/${subcategorySlug(category)}/${slug}`;
    return (
      <article key={slug} className={styles.business} data-kind="service">
        <Link href={href} className={styles.businessPhoto} tabIndex={-1} aria-hidden="true">
          <img src={serviceImage(category, service).src} alt="" loading="lazy" />
          <svg className={styles.businessCurve} viewBox="0 0 60 100" preserveAspectRatio="none"><path d="M6 -1C38 20 50 62 56 101H61V-1Z" /><path d="M6 -1C38 20 50 62 56 101" vectorEffect="non-scaling-stroke" /></svg>
        </Link>
        <div className={styles.businessBody}>
          <h3><Link href={href}>{service.name}</Link></h3>
          <p className={styles.businessMeta}>{category}<span><MapPin size={16} aria-hidden="true" /> Near {area}</span></p>
          <p className={styles.businessFacts}>{about}</p>
        </div>
        <div className={styles.businessActions}>
          <Link href={href} data-main><Search size={15} aria-hidden="true" /> Find</Link>
          <Link href="/partner/service">List yours</Link>
        </div>
      </article>
    );
  });
}
