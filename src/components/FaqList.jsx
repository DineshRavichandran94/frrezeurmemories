import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import ApiStatus from './ApiStatus.jsx';
import useApiResource from '../hooks/useApiResource.js';

export default function FaqList({ items, limit }) {
  const [open, setOpen] = useState(0);
  const fromApi = items === undefined;
  const { data, loading, error, retry } = useApiResource(fromApi ? '/faqs' : null, fromApi);
  const faqItems = items ?? (Array.isArray(data) ? data : []);
  const shapeError = fromApi && !loading && !error && (
    !Array.isArray(data) || faqItems.some((item) => !item.question || !item.answer)
  )
    ? 'The FAQ response is missing required content.'
    : '';
  const visibleItems = limit === undefined ? faqItems : faqItems.slice(0, limit);
  return (
    <>
      {fromApi && <ApiStatus loading={loading} error={error || shapeError} onRetry={retry} label="frequently asked questions" />}
      {fromApi && !loading && !error && !shapeError && faqItems.length === 0 && <p className="api-status">No frequently asked questions are available yet.</p>}
      <div className="faq-list">
        {visibleItems.map((item, index) => (
          <div className={`faq-item ${open === index ? 'is-open' : ''}`} key={item.id || item.question}>
            <button type="button" aria-expanded={open === index} onClick={() => setOpen(open === index ? -1 : index)}>
              <span>{item.question}</span><Plus size={19} />
            </button>
            <AnimatePresence initial={false}>
              {open === index && (
                <motion.div className="faq-answer" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                  <p>{item.answer}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </>
  );
}
