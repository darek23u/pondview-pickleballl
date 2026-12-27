import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './HomeGallery.css';

const photos = [
  ['home-courtside', 'Blue court with palm trees and shaded seating beyond the net'],
  ['evening-group', 'Players gathered at the net under the evening lights'],
  ['courtside-friends', 'Friends sharing a meal under a courtside umbrella'],
  ['duo-smiles', 'Two friends smiling beside the courts'],
  ['family-food', 'Families enjoying lunch together at Pondview'],
];

export function HomeGallery() {
  const [index, setIndex] = useState(0);
  const start = useRef<Touch | null>(null);
  const move = (step: number) => setIndex(i => (i + step + photos.length) % photos.length);
  const [file, alt] = photos[index];

  return (
    <section className="home-banner wrap" aria-label="Pondview photo gallery"
      aria-roledescription="carousel"
      onKeyDown={e => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          move(e.key === 'ArrowLeft' ? -1 : 1);
        }
      }}>
      <img src={'/images/' + file + '.webp'} alt={alt} loading="lazy"
        onTouchStart={e => { start.current = e.touches.length === 1 ? e.touches[0] : null; }}
        onTouchCancel={() => { start.current = null; }}
        onTouchEnd={e => {
          if (!start.current) return;
          const end = e.changedTouches[0];
          const dx = end.clientX - start.current.clientX;
          const dy = end.clientY - start.current.clientY;
          start.current = null;
          if (Math.abs(dx) > Math.max(40, Math.abs(dy))) move(dx < 0 ? 1 : -1);
        }}
      />
      <div className="gallery-controls">
        <button type="button" aria-label="Previous photo" onClick={() => move(-1)}>
          <ChevronLeft aria-hidden="true" />
        </button>
        <span aria-live="polite" aria-atomic="true">{index + 1} / {photos.length}</span>
        <button type="button" aria-label="Next photo" onClick={() => move(1)}>
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
