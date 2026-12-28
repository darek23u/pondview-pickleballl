import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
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
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [visible, setVisible] = useState(false);
  const gallery = useRef<HTMLElement>(null);
  const start = useRef<{ clientX: number; clientY: number } | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.intersectionRatio >= 0.25);
    }, { threshold: 0.25 });
    if (gallery.current) observer.observe(gallery.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (paused || !visible) return;
    const next = (index + 1) % photos.length;
    const preload = new Image();
    preload.src = '/images/' + photos[next][0] + '.webp';
    const timer = window.setTimeout(() => setIndex(next), 5000);
    return () => window.clearTimeout(timer);
  }, [index, paused, visible]);

  const move = (step: number) => setIndex(i => (i + step + photos.length) % photos.length);
  const [file, alt] = photos[index];

  return (
    <section ref={gallery} className="home-banner wrap" aria-label="Pondview photo gallery"
      aria-roledescription="carousel"
      onKeyDown={e => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          move(e.key === 'ArrowLeft' ? -1 : 1);
        }
      }}>
      <img key={file} src={'/images/' + file + '.webp'} alt={alt} loading="lazy"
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
        <button type="button" className="gallery-toggle"
          aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
          onClick={() => setPaused(value => !value)}>
          {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
        </button>
        <button type="button" aria-label="Previous photo" onClick={() => move(-1)}>
          <ChevronLeft aria-hidden="true" />
        </button>
        <span aria-live={paused ? "polite" : "off"} aria-atomic="true">{index + 1} / {photos.length}</span>
        <button type="button" aria-label="Next photo" onClick={() => move(1)}>
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
