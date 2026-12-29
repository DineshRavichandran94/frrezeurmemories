import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

export default function ImageLightbox({ images, activeIndex, onChange, onClose, label }) {
  const closeButtonRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const isOpen = activeIndex !== null && Boolean(images[activeIndex]);
  const activeImage = isOpen ? images[activeIndex] : null;

  useEffect(() => {
    if (!isOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [isOpen]);

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    } else if (event.key === 'ArrowRight' && images.length > 1) {
      event.preventDefault();
      onChange((activeIndex + 1) % images.length);
    } else if (event.key === 'ArrowLeft' && images.length > 1) {
      event.preventDefault();
      onChange((activeIndex - 1 + images.length) % images.length);
    } else if (event.key === 'Tab') {
      const buttons = event.currentTarget.querySelectorAll('button:not([disabled])');
      const firstButton = buttons[0];
      const lastButton = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === firstButton) {
        event.preventDefault();
        lastButton.focus();
      } else if (!event.shiftKey && document.activeElement === lastButton) {
        event.preventDefault();
        firstButton.focus();
      }
    }
  };

  return (
    <AnimatePresence>
      {activeImage && <motion.div
        className="lightbox"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={reducedMotion ? undefined : { opacity: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.2 }}
        onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
        onKeyDown={handleKeyDown}
      >
        <button ref={closeButtonRef} type="button" className="lightbox-close" onClick={onClose} aria-label="Close image"><X /></button>
        {images.length > 1 && <>
          <button type="button" className="lightbox-prev" onClick={() => onChange((activeIndex - 1 + images.length) % images.length)} aria-label="Previous image"><ArrowLeft /></button>
          <button type="button" className="lightbox-next" onClick={() => onChange((activeIndex + 1) % images.length)} aria-label="Next image"><ArrowRight /></button>
        </>}
        <figure>
          <img src={activeImage.src} alt={activeImage.alt} />
          {activeImage.caption && <figcaption>{activeImage.caption}</figcaption>}
        </figure>
      </motion.div>}
    </AnimatePresence>
  );
}
