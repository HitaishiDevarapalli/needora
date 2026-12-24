import Header from '@/components/Header';
import Footer from '@/components/Footer';
import DoraCinematicStory from '@/components/DoraCinematicStory';
import TechnicalSlideshow from '@/components/TechnicalSlideshow';
import brandStyles from '@/components/NeedoraBrandTheme.module.css';

export default function ExperiencePage() {
  return (
    <div className={brandStyles.brand}>
      <Header />
      <main>
        <DoraCinematicStory />
        <TechnicalSlideshow />
      </main>
      <Footer />
    </div>
  );
}
