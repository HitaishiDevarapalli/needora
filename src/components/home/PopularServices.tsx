import Link from 'next/link';
import styles from './Home.module.css';

const photo = (name: string) => `/images/catalog/${name}`;
const SERVICES = [
  { name: 'Electricians', href: '/categories/electricians', image: photo('service-electrician-panel.jpg') },
  { name: 'Plumbers', href: '/categories/plumbers', image: photo('service-plumber-tap.jpg') },
  { name: 'AC repair', href: '/categories/ac-services', image: photo('service-ac-cooling-check.webp') },
  { name: 'Home cleaning', href: '/categories/cleaning', image: photo('service-cleaning-home.jpg') },
  { name: 'Salons', href: '/categories/beauty-services', image: photo('service-beauty-salon.jpg') },
  { name: 'Car and bike repair', href: '/categories/auto-mechanics', image: photo('service-auto-car.jpg') },
];

export default function PopularServices() {
  return (
    <section className={styles.section} aria-labelledby="popular-services-title">
      <div className={styles.heading}>
        <h2 id="popular-services-title">Popular services</h2>
        <Link href="/services">All services</Link>
      </div>
      <ul className={styles.photoCards}>
        {SERVICES.map((s) => (
          <li key={s.name}>
            <Link href={s.href}>
              <img src={s.image} alt="" loading="lazy" />
              <span>{s.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
