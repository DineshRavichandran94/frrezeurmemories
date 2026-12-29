import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { frameStyles } from '../data/site.js';
import Reveal from './Reveal.jsx';
import SectionHeading from './SectionHeading.jsx';
import ApiStatus from './ApiStatus.jsx';
import useApiResource from '../hooks/useApiResource.js';

export default function FrameShowcase() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const { data, error, retry } = useApiResource('/frame-styles');
  const styles = Array.isArray(data) ? data : frameStyles;
  const selectedStyle = styles[Math.min(selectedIndex, styles.length - 1)];
  const reducedMotion = useReducedMotion();

  if (!selectedStyle) {
    return <section className="frame-section section-pad"><div className="site-container"><ApiStatus error={error || 'No frame styles are available.'} onRetry={retry} label="frame styles" /></div></section>;
  }

  return (
    <section className="frame-section section-pad">
      <div className="site-container">
        <ApiStatus error={error} onRetry={retry} label="frame styles" />
        <Reveal className="section-intro-row">
          <SectionHeading
            eyebrow="A finish that feels like yours"
            title={<>Thoughtful details.<br /><em>Personal frames.</em></>}
            description="Explore our 3D casting collections and a few frame styles from our portfolio."
          />
          <Link className="under-link" to="/gallery">See more keepsakes <ArrowUpRight size={16} /></Link>
        </Reveal>
        <div className="frame-showcase-grid">
          <Reveal className="frame-preview">
            <AnimatePresence mode="wait">
              <motion.img
                key={selectedStyle.name}
                src={selectedStyle.image}
                alt={selectedStyle.alt}
                initial={reducedMotion ? false : { opacity: 0, scale: 1.025 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reducedMotion ? undefined : { opacity: 0, scale: 0.99 }}
                transition={{ duration: reducedMotion ? 0 : 0.35 }}
                loading="lazy"
              />
            </AnimatePresence>
            <span className="frame-preview-label">From our portfolio</span>
            <span className="frame-preview-count">{String(Math.min(selectedIndex, styles.length - 1) + 1).padStart(2, '0')} / {String(styles.length).padStart(2, '0')}</span>
          </Reveal>
          <div className="frame-selection">
            <AnimatePresence mode="wait">
              <motion.div
                className="frame-selection-copy"
                key={selectedStyle.name}
                initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: reducedMotion ? 0 : 0.25 }}
              >
                <span>{selectedStyle.eyebrow || 'Personalized finish'}</span>
                <h3>{selectedStyle.name}</h3>
                <p>{selectedStyle.detail} Ask our studio about options for your casting.</p>
              </motion.div>
            </AnimatePresence>
            <div className="frame-options" role="group" aria-label="Explore casting collections and frame styles">
              {styles.map((style, index) => (
                <button
                  type="button"
                  className={`frame-option${selectedIndex === index ? ' is-selected' : ''}`}
                  key={style.name}
                  aria-pressed={selectedIndex === index}
                  onClick={() => setSelectedIndex(index)}
                >
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  {style.name}
                  <ArrowUpRight size={17} aria-hidden="true" />
                </button>
              ))}
            </div>
            <Link className="button button-dark" to="/contact">Ask about frame options <ArrowUpRight size={17} /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
