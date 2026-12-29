import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BadgeCheck, CalendarDays, ChevronLeft, ChevronRight, Frame, Hand, Heart, House, Layers, MessageCircle, Pause, Play, Quote, Sparkles, Star } from 'lucide-react';
import Seo from '../components/Seo.jsx';
import HeroSlider from '../components/HeroSlider.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import Reveal from '../components/Reveal.jsx';
import ServiceCard from '../components/ServiceCard.jsx';
import FaqList from '../components/FaqList.jsx';
import FrameShowcase from '../components/FrameShowcase.jsx';
import HomeVideoCarousel from '../components/HomeVideoCarousel.jsx';
import ApiStatus from '../components/ApiStatus.jsx';
import useApiResource from '../hooks/useApiResource.js';
import { normalizeGalleryItem } from '../lib/normalizeGalleryItem.js';
import { normalizeService } from '../lib/normalizeService.js';
import { frameStyles as defaultFrameStyles, processSteps as defaultProcessSteps, trustItems as defaultTrustItems } from '../data/site.js';
import { useSiteSection, useSiteSettings } from '../context/SiteSettingsContext.jsx';
import EditableHeading from '../components/EditableHeading.jsx';

gsap.registerPlugin(ScrollTrigger);

const processIcons = [MessageCircle, Hand, Sparkles, BadgeCheck];
const trustIcons = { certificate: BadgeCheck, sparkles: Sparkles, house: House, heart: Heart };

function TestimonialSlider({ testimonials, loading, error, retry }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion = useReducedMotion();
  const currentIndex = testimonials.length ? activeIndex % testimonials.length : 0;

  const showPrevious = () => {
    setActiveIndex((current) => (current - 1 + testimonials.length) % testimonials.length);
  };

  const showNext = () => {
    setActiveIndex((current) => (current + 1) % testimonials.length);
  };

  useEffect(() => {
    if (paused || reducedMotion || testimonials.length < 2) return undefined;

    const interval = window.setInterval(showNext, 5000);
    return () => window.clearInterval(interval);
  }, [paused, reducedMotion, testimonials.length]);

  if (loading || error) return <ApiStatus loading={loading} error={error} onRetry={retry} label="customer reviews" />;
  if (testimonials.length === 0) return <p className="api-status">No approved customer reviews are available yet.</p>;

  const active = testimonials[currentIndex];
  const sideTestimonials = testimonials
    .filter((_, index) => index !== currentIndex)
    .slice(0, 2);

  return (
    <div
      className="testimonial-layout"
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') showPrevious();
        if (event.key === 'ArrowRight') showNext();
      }}
      aria-label="Google review testimonial slider"
    >
      <Reveal className="testimonial-featured" delay={0.08}>
        <Quote className="testimonial-quote-icon" size={30} strokeWidth={1.4} aria-hidden="true" />
        <blockquote id="testimonial-title" aria-live="polite">“{active.quote}”</blockquote>
        <div className="testimonial-person">
          <span>{active.name.charAt(0)}</span>
          <div><strong>{active.name}</strong><small>Google review</small></div>
        </div>
      </Reveal>

      <div className="testimonial-stack">
        {sideTestimonials.map((testimonial, index) => (
          <Reveal className="testimonial-small" key={`${testimonial.name}-${activeIndex}-${index}`} delay={0.12 + index * 0.08}>
            <div className="testimonial-small-rating" aria-label={testimonial.rating ? `${testimonial.rating} out of 5 stars` : 'Rating not provided'}>
              {Array.from({ length: testimonial.rating }, (_, star) => <Star key={star} size={12} fill="currentColor" />)}
            </div>
            <blockquote>“{testimonial.quote}”</blockquote>
            <strong>{testimonial.name}</strong>
          </Reveal>
        ))}
      </div>

      <div className="testimonial-controls">
        <button type="button" onClick={showPrevious} aria-label="Previous testimonial">
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <div className="testimonial-dots" aria-label="Choose testimonial">
          {testimonials.map((testimonial, index) => (
            <button
              type="button"
              key={testimonial.name}
              className={index === currentIndex ? 'is-active' : ''}
              onClick={() => setActiveIndex(index)}
              aria-label={`Show testimonial ${index + 1} of ${testimonials.length}`}
              aria-current={index === currentIndex ? 'true' : undefined}
            />
          ))}
        </div>
        <button type="button" onClick={showNext} aria-label="Next testimonial">
          <ChevronRight size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="testimonial-pause"
          onClick={() => setPaused((current) => !current)}
          aria-label={paused ? 'Play testimonials automatically' : 'Pause testimonials'}
          aria-pressed={paused}
        >
          {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

function CountUp({ value }) {
  const elementRef = useRef(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return undefined;

    if (reducedMotion) {
      element.textContent = String(value);
      return undefined;
    }

    const context = gsap.context(() => {
      const counter = { current: 0 };
      gsap.to(counter, {
        current: value,
        duration: 1.4,
        ease: 'power3.out',
        onUpdate: () => {
          element.textContent = String(Math.round(counter.current));
        },
        scrollTrigger: {
          trigger: element,
          start: 'top 88%',
          once: true,
        },
      });
    }, element);

    return () => context.revert();
  }, [value, reducedMotion]);

  return (
    <>
      <span className="metric-value" ref={elementRef} aria-hidden="true">{reducedMotion ? value : 0}</span>
      <span className="sr-only">{value}</span>
    </>
  );
}

const schema = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: 'Freeze Ur Memories',
  url: 'https://www.freezeurmemories.in/',
  telephone: '+91 93420 30310',
  email: 'freezeurmemories@gmail.com',
  description: '3D casting and impression studio in Coimbatore serving families across Tamil Nadu.',
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Coimbatore',
    addressRegion: 'Tamil Nadu',
    addressCountry: 'IN',
  },
  areaServed: { '@type': 'AdministrativeArea', name: 'Tamil Nadu' },
  image: 'https://www.freezeurmemories.in/images/fum/optimized/family-casting.jpg',
};

export default function Home() {
  const { settings } = useSiteSettings();
  const story = useSiteSection('home-story', {
    eyebrow: 'Our story',
    heading: 'Turning precious moments into timeless keepsakes.',
    emphasis: 'timeless keepsakes.',
    paragraphs: [
      'We make 3D castings of baby hands and feet, and impressions for siblings, couples and families. Choose a frame with our team to finish your keepsake.',
      'Based in Coimbatore, our studio offers home service across Tamil Nadu. Freeze Ur Memories has been creating castings since 2018.',
    ],
    image: '/images/golden-casting-memories.png',
    alt: 'Baby, couple and family 3D casting keepsakes from Freeze Ur Memories',
    buttonText: 'Read our story',
    buttonUrl: '/about',
  });
  const { data: servicesData, loading: servicesLoading, error: servicesError, retry: retryServices } = useApiResource('/services');
  const { data: galleryData, loading: galleryLoading, error: galleryError, retry: retryGallery } = useApiResource('/gallery');
  const { data: testimonialsData, loading: testimonialsLoading, error: testimonialsError, retry: retryTestimonials } = useApiResource('/testimonials');
  const { data: trustData, error: trustError, retry: retryTrust } = useApiResource('/trust-items');
  const { data: processData, error: processError, retry: retryProcess } = useApiResource('/process-steps');
  const { data: frameData } = useApiResource('/frame-styles');
  const trust = Array.isArray(trustData) ? trustData : defaultTrustItems;
  const processSteps = Array.isArray(processData) ? processData : defaultProcessSteps;
  const frameStyles = Array.isArray(frameData) ? frameData : defaultFrameStyles;
  const ratingValue = Number(settings.googleReviewRating);
  const countValue = Number(settings.googleReviewCount);
  const reviewRating = settings.googleReviewRating && Number.isFinite(ratingValue) && ratingValue >= 0 && ratingValue <= 5 ? ratingValue : 4.9;
  const reviewCount = settings.googleReviewCount && Number.isSafeInteger(countValue) && countValue >= 0 ? countValue : 297;
  const reviewsUrl = settings.googleReviewsUrl || 'https://www.google.com/maps/search/?api=1&query=Freeze%20Your%20Memories%20Coimbatore';
  const services = Array.isArray(servicesData) ? servicesData.map(normalizeService) : [];
  const galleryItems = Array.isArray(galleryData) ? galleryData.map(normalizeGalleryItem) : [];
  const testimonials = Array.isArray(testimonialsData) ? testimonialsData.map((item) => ({
    ...item,
    name: item.name || item.customerName || '',
    quote: item.quote || item.reviewContent || item.review || '',
    rating: item.rating == null ? 0 : Number(item.rating),
  })) : [];
  const servicesShapeError = !servicesLoading && !servicesError && (
    !Array.isArray(servicesData) || services.some((service) => !service.id || !service.slug || !service.name || !service.image)
  )
    ? 'The service response is missing required details.'
    : '';
  const galleryShapeError = !galleryLoading && !galleryError && (
    !Array.isArray(galleryData) || galleryItems.some((item) => !item.image || !item.title || !item.alt)
  ) ? 'The portfolio response is missing required image metadata.' : '';
  const testimonialsShapeError = !testimonialsLoading && !testimonialsError && (
    !Array.isArray(testimonialsData) || testimonials.some((item) => !item.name || !item.quote || !Number.isInteger(item.rating) || item.rating < 0 || item.rating > 5)
  ) ? 'The review response is missing required content.' : '';
  const counters = [
    { value: 2018, label: 'Creating keepsakes since', detail: 'Handcrafted in our Coimbatore studio.', icon: CalendarDays },
    { value: services.length, label: 'Casting collections', detail: 'For babies, kids, siblings, couples and families.', icon: Layers },
    { value: frameStyles.length, label: 'Frame styles', detail: 'Personalized finishes for your keepsake.', icon: Frame },
  ];

  return (
    <>
      <Seo path="/" schema={schema} />
      <HeroSlider />
      <section className="trust-band">
        <div className="site-container trust-grid">{trust.map(({ icon, title, detail }) => { const Icon = trustIcons[icon]; return Icon && <Reveal className="trust-item" key={title}><span className="trust-icon"><Icon size={20} /></span><span><strong>{title}</strong><small>{detail}</small></span></Reveal>; })}</div>
        <div className="site-container"><ApiStatus error={trustError} onRetry={retryTrust} label="studio highlights" /></div>
      </section>

      <section className="section-pad about-section" id="about">
        <div className="site-container about-grid">
          <Reveal className="about-visual about-visual-story">
            <img className="about-main-image" src={story.image} alt={story.alt} width="1152" height="768" loading="lazy" decoding="async" />
          </Reveal>
          <Reveal className="about-copy" delay={0.1}>
            <SectionHeading eyebrow={story.eyebrow} title={<EditableHeading text={story.heading} emphasis={story.emphasis} />} />
            {(Array.isArray(story.paragraphs) ? story.paragraphs : []).map((paragraph, index) => <p key={`${index}-${paragraph}`}>{paragraph}</p>)}
            <Link to={story.buttonUrl} className="under-link">{story.buttonText} <ArrowUpRight size={16} /></Link>
          </Reveal>
        </div>
      </section>

      <section className="metrics-section" aria-labelledby="metrics-title">
        <div className="site-container metrics-inner">
          <div className="metrics-intro">
            <span className="eyebrow"><i /> Our studio by numbers</span>
            <h2 id="metrics-title">Every detail, made <em>personal.</em></h2>
          </div>
          <div className="metrics-grid">
            {servicesLoading || servicesError || servicesShapeError
              ? <ApiStatus loading={servicesLoading} error={servicesError || servicesShapeError} onRetry={retryServices} label="studio statistics" />
              : counters.map(({ value, label, detail, icon: Icon }, index) => (
              <Reveal as="article" className="metric-item" key={label} delay={index * 0.1}>
                <span className="metric-icon"><Icon size={22} strokeWidth={1.6} aria-hidden="true" /></span>
                <CountUp value={value} />
                <h3>{label}</h3>
                <p>{detail}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section-pad services-section" id="services">
        <div className="site-container">
          <Reveal className="section-intro-row"><SectionHeading eyebrow="Casting collections" title={<>Some moments deserve <em>a forever place.</em></>} description="Choose a moment that matters. We’ll preserve it with care, artistry and a finish that feels personal to you." /><Link className="under-link" to="/services">See all services <ArrowRight size={16} /></Link></Reveal>
          <ApiStatus loading={servicesLoading} error={servicesError || servicesShapeError} onRetry={retryServices} label="casting services" />
          {!servicesLoading && !servicesError && !servicesShapeError && services.length === 0 && <p className="api-status">No casting services are available yet.</p>}
          <div className="services-grid">{services.map((service, index) => <Reveal key={service.id || service.slug} delay={index * 0.06}><ServiceCard service={service} index={index} /></Reveal>)}</div>
        </div>
      </section>

      <section className="process-section section-pad" id="process">
        <div className="site-container">
          <Reveal><SectionHeading centered eyebrow="How it works" title={<>From a moment to <em>a memory.</em></>} /></Reveal>
          <div className="process-grid">
            {processSteps.map(({ number, title, summary }, index) => {
              const StepIcon = processIcons[index % processIcons.length];
              return (
                <Reveal className="process-step" key={number} delay={index * 0.08}>
                  <span className="step-number">{number}</span><span className="step-mark"><StepIcon size={27} strokeWidth={1.5} aria-hidden="true" /></span>
                  <h3>{title}</h3><p>{summary}</p>
                </Reveal>
              );
            })}
          </div>
          <ApiStatus error={processError} onRetry={retryProcess} label="casting process steps" />
          <Link className="under-link process-more" to="/how-it-works">See the full casting process <ArrowRight size={16} /></Link>
        </div>
      </section>

      <FrameShowcase />

      <section className="keepsake-section">
        <div className="site-container keepsake-grid">
          <Reveal className="keepsake-copy">
            <SectionHeading eyebrow="Made with care" title={<>More than an impression.<br /><em>A piece of your story.</em></>} />
            <p>Every casting begins with a moment that matters. We bring the studio experience to your home across Tamil Nadu and work with you on a personal keepsake design.</p>
            <Link to="/booking" className="button button-light">Plan a home visit <ArrowUpRight size={17} /></Link>
          </Reveal>
          <Reveal className="keepsake-photo" delay={0.12}><img src="/images/fum/categories/elegant-3d-casting-collections-collage.png" alt="Elegant 3D casting collections for babies, couples, siblings, kids and families" loading="lazy" /><span>Handmade for your family</span></Reveal>
        </div>
      </section>

      <section className="section-pad gallery-section" id="gallery">
        <div className="site-container">
          <Reveal className="section-intro-row"><SectionHeading eyebrow="From our portfolio" title={<>Little moments, <em>held close.</em></>} description="A selection of real casting work from the Freeze Ur Memories portfolio." /><Link className="under-link" to="/gallery">View the gallery <ArrowRight size={16} /></Link></Reveal>
          <ApiStatus loading={galleryLoading} error={galleryError || galleryShapeError} onRetry={retryGallery} label="portfolio images" />
          <div className="home-gallery">
            {galleryItems.slice(0, 3).map((item, index) => <Reveal className={`home-gallery-item gallery-shot-${index}`} key={item.id || item.image} delay={index * 0.07}><Link to="/gallery"><img src={item.image} alt={item.alt} loading="lazy" /><span>{item.title} <ArrowUpRight size={15} /></span></Link></Reveal>)}
          </div>
        </div>
      </section>

      <HomeVideoCarousel />

      <section className="testimonial-section section-pad" aria-labelledby="testimonial-title">
        <div className="site-container">
          <Reveal className="testimonial-heading">
            <SectionHeading eyebrow="Kind words" title={<>Memories shared,<em> feelings kept.</em></>} />
            <a
              className="google-rating"
              href={reviewsUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="View Freeze Your Memories on Google Maps"
            >
              <strong>{reviewRating.toFixed(1)}</strong>
              <span className="google-stars" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((star) => <Star key={star} size={14} fill="currentColor" />)}
              </span>
              <small>{reviewCount} Google reviews</small>
            </a>
          </Reveal>

          <TestimonialSlider
            testimonials={testimonials}
            loading={testimonialsLoading}
            error={testimonialsError || testimonialsShapeError}
            retry={retryTestimonials}
          />
        </div>
      </section>

      <section className="faq-section section-pad" id="faq">
        <div className="site-container faq-layout">
          <Reveal className="faq-intro"><SectionHeading eyebrow="Good to know" title={<>A few things you <em>may be wondering.</em></>} description="Every family is different. If you have a question that isn’t covered here, we’re happy to help." /><Link className="under-link" to="/contact">Ask us directly <ArrowUpRight size={15} /></Link></Reveal>
          <Reveal>
            <FaqList limit={3} />
            <Link className="under-link faq-list-more" to="/faqs">See all frequently asked questions <ArrowRight size={16} /></Link>
          </Reveal>
        </div>
      </section>

      <section className="home-cta">
        <div className="site-container home-cta-inner">
          <span className="eyebrow eyebrow-light"><i /> Begin with a moment</span>
          <h2>Some memories are <em>too precious to outgrow.</em></h2>
          <p>Tell us what you’d like to preserve. We’ll help you plan a casting session that feels right for your family.</p>
          <Link className="button button-light" to="/booking">Enquire about a casting <ArrowUpRight size={17} /></Link>
        </div>
      </section>
    </>
  );
}
