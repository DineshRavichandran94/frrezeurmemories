import { Link } from 'react-router-dom';
import { ArrowUpRight, BadgeCheck, Hand, MessageCircle, Sparkles } from 'lucide-react';
import Seo from '../components/Seo.jsx';
import Reveal from '../components/Reveal.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import { processSteps } from '../data/site.js';
import ApiStatus from '../components/ApiStatus.jsx';
import useApiResource from '../hooks/useApiResource.js';
import EditableHeading from '../components/EditableHeading.jsx';
import { useSiteSection } from '../context/SiteSettingsContext.jsx';

const stepIcons = [MessageCircle, Hand, Sparkles, BadgeCheck];

export default function HowItWorks() {
  const { data, error, retry } = useApiResource('/process-steps');
  const hero = useSiteSection('how-hero', {
    eyebrow: 'The casting process',
    heading: 'A thoughtful process for a personal keepsake.',
    emphasis: 'a personal keepsake.',
    description: 'From your first enquiry to choosing a finish, the studio will help you plan a casting around the people and moment you want to remember.',
    image: '/images/fum/optimized/family-casting.jpg',
    alt: 'Family hand casting keepsake created by Freeze Ur Memories',
    buttonText: 'Plan your casting',
    buttonUrl: '/booking',
  });
  const processIntro = useSiteSection('how-process', {
    eyebrow: 'Four simple steps',
    heading: 'From a moment to a memory.',
    emphasis: 'a memory.',
    description: 'Every casting starts with a conversation. These steps show what to discuss with the studio as you plan your keepsake.',
  });
  const steps = Array.isArray(data) ? data : processSteps;
  return (
    <>
      <Seo
        title="How 3D Casting Works"
        path="/how-it-works"
        description="Learn how to plan a personalized 3D casting keepsake with Freeze Ur Memories in Coimbatore, from choosing a session to confirming the finished design."
      />
      <section className="inner-hero inner-hero-services">
        <div className="site-container inner-hero-layout">
          <div className="inner-hero-content">
            <span className="eyebrow"><i /> {hero.eyebrow}</span>
            <h1><EditableHeading text={hero.heading} emphasis={hero.emphasis} /></h1>
            <p>{hero.description}</p>
            <Link className="button button-dark" to={hero.buttonUrl}>{hero.buttonText} <ArrowUpRight size={17} /></Link>
          </div>
          <div className="inner-hero-visual">
            <img src={hero.image} alt={hero.alt} />
          </div>
        </div>
      </section>
      <section className="process-section section-pad process-page">
        <div className="site-container">
          <Reveal>
            <SectionHeading
              centered
              eyebrow={processIntro.eyebrow}
              title={<EditableHeading text={processIntro.heading} emphasis={processIntro.emphasis} />}
              description={processIntro.description}
            />
          </Reveal>
          <div className="process-grid">
            {steps.map(({ number, title, summary, detail }, index) => {
              const StepIcon = stepIcons[index % stepIcons.length];
              return (
                <Reveal className="process-step" key={number} delay={index * 0.08}>
                  <span className="step-number">{number}</span>
                  <span className="step-mark"><StepIcon size={27} strokeWidth={1.5} aria-hidden="true" /></span>
                  <h3>{title}</h3>
                  <p>{summary}</p>
                  <p>{detail}</p>
                </Reveal>
              );
            })}
          </div>
          <ApiStatus error={error} onRetry={retry} label="casting process steps" />
        </div>
      </section>
      <section className="simple-cta">
        <div className="site-container">
          <p>Have questions about the session or your location?</p>
          <Link className="under-link" to="/contact">Talk to the studio <ArrowUpRight size={16} /></Link>
        </div>
      </section>
    </>
  );
}
