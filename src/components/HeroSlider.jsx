import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import ApiStatus from './ApiStatus.jsx';
import useApiResource from '../hooks/useApiResource.js';

const intervalMs = 5600;

export default function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [interacting, setInteracting] = useState(false);
  const startX = useRef(null);
  const reducedMotion = useReducedMotion();
  const { data, loading, error, retry } = useApiResource('/banners');
  const slides = useMemo(() => (Array.isArray(data) ? data.map((banner) => ({
    ...banner,
    image: banner.desktopImage || banner.image || banner.imageUrl,
    alt: banner.alt || banner.altText || banner.imageAlt || banner.title,
    label: banner.label || banner.title,
    link: banner.buttonLink || banner.buttonUrl || banner.link || '/services',
    cta: banner.buttonText || banner.cta || 'Explore',
  })) : []), [data]);
  const shapeError = !loading && !error && (!Array.isArray(data) || slides.some((slide) => !slide.image || !slide.alt || !slide.label))
    ? 'The banner response is missing required image or title data.'
    : '';
  const activeSlide = slides[index];

  useEffect(() => {
    if (!activeSlide) return;
    const nextSlide = new window.Image();
    nextSlide.src = slides[(index + 1) % slides.length]?.image;
  }, [index, activeSlide, slides]);

  useEffect(() => {
    if (!slides.length || !playing || reducedMotion || interacting) return undefined;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % slides.length), intervalMs);
    return () => window.clearInterval(timer);
  }, [playing, reducedMotion, interacting, index, slides.length]);

  const step = (direction) => setIndex((current) => (current + direction + slides.length) % slides.length);
  if (loading || error || shapeError || !activeSlide) {
    return (
      <section className="hero-section">
        <div className="hero-banner-viewport">
          <ApiStatus loading={loading} error={error || shapeError || (!slides.length && !loading ? 'No active banners are available.' : '')} onRetry={retry} label="featured banners" />
        </div>
      </section>
    );
  }

  return (
    <section
      className="hero-section"
      aria-label="Featured casting collections"
      role="region"
      aria-roledescription="carousel"
      onMouseEnter={() => setInteracting(true)}
      onMouseLeave={() => setInteracting(false)}
      onFocusCapture={() => setInteracting(true)}
      onBlurCapture={() => setInteracting(false)}
      onTouchStart={(event) => { setInteracting(true); startX.current = event.touches[0].clientX; }}
      onTouchEnd={(event) => {
        if (startX.current === null) return;
        const distance = event.changedTouches[0].clientX - startX.current;
        if (Math.abs(distance) > 48) step(distance < 0 ? 1 : -1);
        startX.current = null;
        setInteracting(false);
      }}
    >
      <h1 className="sr-only">3D casting keepsakes for babies, siblings, families and couples</h1>
      <div className="hero-banner-viewport">
        <AnimatePresence mode="wait" initial={false}>
          <picture key={activeSlide.image} className="hero-banner-picture">
            {activeSlide.mobileImage && <source media="(max-width: 600px)" srcSet={activeSlide.mobileImage} />}
            <motion.img
              className="hero-banner-image"
              src={activeSlide.image}
              alt={activeSlide.alt}
              width="1024"
              height="396"
              initial={reducedMotion ? false : { opacity: 0, scale: 1.015 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 1.01 }}
              transition={{ duration: reducedMotion ? 0 : 0.6 }}
              loading="eager"
              fetchpriority={index === 0 ? 'high' : 'auto'}
              decoding="async"
            />
          </picture>
        </AnimatePresence>
      </div>
      <div className="hero-banner-toolbar">
        <div className="hero-banner-actions">
          <Link to="/booking" className="button button-dark">Book your casting <ArrowUpRight size={17} /></Link>
          {activeSlide.link.startsWith('http')
            ? <a href={activeSlide.link} className="hero-secondary" target="_blank" rel="noreferrer">{activeSlide.cta}<ArrowRight size={16} /></a>
            : <Link to={activeSlide.link} className="hero-secondary">{activeSlide.cta}<ArrowRight size={16} /></Link>}
        </div>
        <div className="hero-controls" role="group" aria-label="Banner controls">
          <button type="button" className="slider-control" onClick={() => step(-1)} aria-label="Previous slide"><ArrowLeft size={17} /></button>
          <div className="slider-pagination" role="group" aria-label="Choose a banner">
            {slides.map((slide, slideIndex) => (
              <button
                type="button"
                key={slide.label}
                aria-label={`Go to ${slide.label} banner`}
                aria-current={slideIndex === index ? 'true' : undefined}
                className={slideIndex === index ? 'selected' : ''}
                onClick={() => setIndex(slideIndex)}
              >
                {String(slideIndex + 1).padStart(2, '0')}
              </button>
            ))}
          </div>
          <button type="button" className="slider-control" onClick={() => step(1)} aria-label="Next slide"><ArrowRight size={17} /></button>
          <button type="button" className="slider-control" onClick={() => setPlaying((current) => !current)} aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}>
            {playing ? <Pause size={15} /> : <Play size={15} />}
          </button>
        </div>
      </div>
      <div className={`hero-progress ${playing && !reducedMotion && !interacting ? 'is-running' : ''}`} key={`${index}-${playing}-${interacting}`} style={{ animationDuration: `${intervalMs}ms` }} />
    </section>
  );
}
