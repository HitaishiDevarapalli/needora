import Header from '@/components/Header';
import Footer from '@/components/Footer';
import TechnicalSlideshow from '@/components/TechnicalSlideshow';
import brandStyles from '@/components/NeedoraBrandTheme.module.css';

export default function ExperiencePage() {
  return (
    <div className={`premium-site ${brandStyles.brand}`}>
      <Header />
      <main>
        <TechnicalSlideshow immersive />
      </main>
      <Footer />
    </div>
  );
}
