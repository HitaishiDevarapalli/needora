import Header from '@/components/Header';
import Footer from '@/components/Footer';
import PageHead from '@/components/ui/PageHead';
import photos from '@/data/servicePhotos.json';

export const metadata = { title: 'Photo credits — Needora' };

const nameOf = (key: string) => { const words = key.split('/').pop()!.replaceAll('-', ' '); return words[0].toUpperCase() + words.slice(1); };

/** The people whose photos we use must be named. */
export default function PhotoCreditsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#0C2422]">
      <Header />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <PageHead title="Photo credits" text="Photos that stand in for a service until a business near you adds its own. They come from Wikimedia Commons and were cut to size." />
        <ul className="divide-y divide-[#E6EEEB]">
          {Object.entries(photos as Record<string, { by?: string; licence?: string; page?: string }>).filter(([, photo]) => photo.page).map(([key, photo]) => (
            <li key={key} className="flex flex-wrap items-center justify-between gap-x-6 py-3">
              <span><b className="font-semibold">{nameOf(key)}</b> by {photo.by || 'an unnamed author'}</span>
              <a href={photo.page} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-semibold text-[#0B7268] hover:underline">{photo.licence}</a>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </div>
  );
}
