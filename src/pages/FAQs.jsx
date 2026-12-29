import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import Seo from '../components/Seo.jsx';
import Reveal from '../components/Reveal.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import FaqList from '../components/FaqList.jsx';
import ApiStatus from '../components/ApiStatus.jsx';
import useApiResource from '../hooks/useApiResource.js';

export default function FAQs() {
  const { data, loading, error, retry } = useApiResource('/faqs');
  const faqs = Array.isArray(data) ? data : [];
  const shapeError = !loading && !error && (
    !Array.isArray(data) || faqs.some((item) => !item.question || !item.answer)
  )
    ? 'The FAQ response is missing required content.'
    : '';
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };

  return (
    <>
      <Seo
        title="3D Casting FAQs"
        path="/faqs"
        description="Answers about baby, kids, sibling, pet, couple and family 3D casting, home service, keepsake options and booking with Freeze Ur Memories."
        schema={schema}
      />
      <section className="inner-hero inner-hero-services">
        <div className="site-container inner-hero-layout">
          <div className="inner-hero-content">
            <span className="eyebrow"><i /> Helpful answers</span>
            <h1>Questions about <em>3D casting.</em></h1>
            <p>Find practical information about casting sessions, keepsake options, home service and how to contact our Coimbatore studio.</p>
            <Link className="button button-dark" to="/contact">Ask the studio <ArrowUpRight size={17} /></Link>
          </div>
          <div className="inner-hero-visual">
            <img src="/images/fum/optimized/baby-premium.jpg" alt="Personalized baby hand and feet casting keepsake" />
          </div>
        </div>
      </section>
      <section className="faq-section section-pad">
        <div className="site-container faq-layout">
          <Reveal className="faq-intro">
            <SectionHeading
              eyebrow="Frequently asked questions"
              title={<>Good to know <em>before you book.</em></>}
              description="Each family and casting is different. Contact the studio if you need help with a detail not covered here."
            />
            <Link className="under-link" to="/services">Explore casting services <ArrowUpRight size={16} /></Link>
          </Reveal>
          <Reveal>
            <ApiStatus loading={loading} error={error || shapeError} onRetry={retry} label="frequently asked questions" />
            {!loading && !error && !shapeError && faqs.length === 0 && <p className="api-status">No frequently asked questions are available yet.</p>}
            <FaqList items={faqs} />
          </Reveal>
        </div>
      </section>
    </>
  );
}
