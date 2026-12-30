import { CARD_NAME, type PriceCard } from '@/lib/priceCard';
import PhotoGrid from './PhotoViewer';

/** A menu card or rate card as customers read it. */
export default function PriceCardView({ card, name }: { card: PriceCard; name: string }) {
  const sections = card.sections.filter((section) => section.items.length);
  return (
    <section>
      <h2>{CARD_NAME[card.kind]}</h2>
      {sections.length > 0 && (
        <div className="columns-1 gap-12 lg:columns-2">
          {sections.map((section, index) => (
            <div key={index} className="mb-8">
              {section.title && <h3 className="mb-1 break-after-avoid text-[17px] font-bold text-[#0B7268]">{section.title}</h3>}
              <ul>
                {section.items.map((item, row) => (
                  <li key={row} className="flex break-inside-avoid items-baseline justify-between gap-5 border-b border-[#E6EEEB] py-2.5">
                    <span className="min-w-0 [overflow-wrap:anywhere]">{item.name}{item.note && <small className="block text-sm text-[#546C68]">{item.note}</small>}</span>
                    <strong className="shrink-0 tabular-nums">{item.price === null ? 'Ask' : `₹${item.price.toLocaleString('en-IN')}`}</strong>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {card.photos.length > 0 && <PhotoGrid photos={card.photos} name={`${name} ${CARD_NAME[card.kind].toLowerCase()}`} whole />}
    </section>
  );
}
