import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import ImageLightbox from './ImageLightbox.jsx';
import ApiStatus from './ApiStatus.jsx';
import useApiResource from '../hooks/useApiResource.js';
import { normalizeGalleryItem } from '../lib/normalizeGalleryItem.js';

export default function GalleryGrid() {
  const [filter, setFilter] = useState('All');
  const [active, setActive] = useState(null);
  const reducedMotion = useReducedMotion();
  const { data, loading, error, retry } = useApiResource('/gallery');
  const sourceImages = Array.isArray(data) ? data : [];
  const gallery = sourceImages.map(normalizeGalleryItem);
  const shapeError = !loading && !error && (!Array.isArray(data) || gallery.some((item) => !item.image || !item.title || !item.alt))
    ? 'The portfolio response is missing image data.'
    : '';
  const filters = ['All', ...new Set(gallery.map((item) => item.category))];
  const visibleImages = gallery.filter((item) => filter === 'All' || item.category === filter);
  const lightboxImages = visibleImages.map((item) => ({
    src: item.image,
    alt: item.alt,
    caption: `${item.title} · ${item.category} casting`,
  }));

  const handleTilePointerMove = (event) => {
    if (reducedMotion || event.pointerType === 'touch') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
    event.currentTarget.style.setProperty('--gallery-tilt-x', `${((x - 0.5) * 7).toFixed(2)}deg`);
    event.currentTarget.style.setProperty('--gallery-tilt-y', `${((0.5 - y) * 7).toFixed(2)}deg`);
    event.currentTarget.style.setProperty('--gallery-spotlight-x', `${(x * 100).toFixed(1)}%`);
    event.currentTarget.style.setProperty('--gallery-spotlight-y', `${(y * 100).toFixed(1)}%`);
  };

  const resetTilePointer = (event) => {
    event.currentTarget.style.setProperty('--gallery-tilt-x', '0deg');
    event.currentTarget.style.setProperty('--gallery-tilt-y', '0deg');
    event.currentTarget.style.setProperty('--gallery-spotlight-x', '50%');
    event.currentTarget.style.setProperty('--gallery-spotlight-y', '50%');
  };

  return (
    <>
      <div className="gallery-filters" aria-label="Filter portfolio">
        {filters.map((name) => (
          <button type="button" className={filter === name ? 'active' : ''} aria-pressed={filter === name} key={name} onClick={() => { setFilter(name); setActive(null); }}>
            {name}
          </button>
        ))}
      </div>
      <ApiStatus loading={loading} error={error || shapeError} onRetry={retry} label="portfolio images" />
      {!loading && !error && !shapeError && visibleImages.length === 0 && <p className="api-status">No portfolio images are available in this category yet.</p>}
      <motion.div layout={!reducedMotion} className="gallery-grid">
        <AnimatePresence mode="popLayout">
          {visibleImages.map((item, index) => (
            <motion.button
              type="button"
              layout={!reducedMotion}
              key={item.image}
              className={`gallery-tile gallery-tile-${index % 5}`}
              onClick={() => setActive(index)}
              initial={reducedMotion ? false : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.97 }}
              transition={{ duration: reducedMotion ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
              onPointerMove={handleTilePointerMove}
              onPointerLeave={resetTilePointer}
              onPointerCancel={resetTilePointer}
              aria-label={`View ${item.title}`}
            >
              <img src={item.image} alt={item.alt} loading="lazy" />
              <span>{item.title}<small>{item.category} casting</small></span>
            </motion.button>
          ))}
        </AnimatePresence>
      </motion.div>
      <ImageLightbox images={lightboxImages} activeIndex={active} onChange={setActive} onClose={() => setActive(null)} label="Portfolio image" />
    </>
  );
}
