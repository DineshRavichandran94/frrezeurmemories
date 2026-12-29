import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import Seo from '../components/Seo.jsx';
import Reveal from '../components/Reveal.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import ServiceCard from '../components/ServiceCard.jsx';
import FaqList from '../components/FaqList.jsx';
import ImageLightbox from '../components/ImageLightbox.jsx';
import ApiStatus from '../components/ApiStatus.jsx';
import useApiResource from '../hooks/useApiResource.js';
import { normalizeService } from '../lib/normalizeService.js';
import { babyCastingCollections, familyCastingImages, siblingCastingImages } from '../data/site.js';

function babyCollectionImage(folder, image) {
  return `/images/fum/babecasting/${encodeURI(folder)}/${encodeURI(image)}`;
}

function getServiceGalleryImages(folder, filenames, label) {
  return filenames.map((image, index) => ({
    src: `/images/fum/${encodeURI(folder)}/${encodeURI(image)}`,
    alt: `${label} design ${index + 1}`,
    caption: `${label} · Design ${index + 1}`,
  }));
}

export function Services() {
  const { data, loading, error, retry } = useApiResource('/services');
  const services = Array.isArray(data) ? data.map(normalizeService) : [];
  const shapeError = !loading && !error && (
    !Array.isArray(data) || services.some((service) => !service.id || !service.slug || !service.name || !service.image)
  )
    ? 'The service response is missing required details.'
    : '';

  return (
    <>
      <Seo title="3D Casting Services" path="/services" description="Explore baby, kids, sibling, pet, couple and family 3D casting services from Freeze Ur Memories in Coimbatore." />
      <section className="inner-hero inner-hero-services"><div className="site-container inner-hero-layout">
        <div className="inner-hero-content"><span className="eyebrow"><i /> Our services</span><h1>3D casting for<br /><em>babies and families.</em></h1><p>Choose baby, kids, sibling, pet, couple or family casting from our Coimbatore studio.</p><Link className="button button-dark" to="/booking">Book your casting <ArrowUpRight size={17} /></Link></div>
        <div className="inner-hero-visual"><img src="/images/fum/optimized/peacock-frame.jpg" alt="Peacock feather-themed casting frame" /></div>
      </div></section>
      <section className="section-pad services-section"><div className="site-container"><Reveal><SectionHeading eyebrow="Casting collections" title={<>A keepsake for every <em>kind of bond.</em></>} description="Explore the casting sessions currently featured by our studio. Contact us to discuss your idea." /></Reveal><ApiStatus loading={loading} error={error || shapeError} onRetry={retry} label="casting services" />{!loading && !error && !shapeError && services.length === 0 && <p className="api-status">No casting services are available yet.</p>}<div className="services-grid services-page-grid">{services.map((service, index) => <Reveal key={service.id || service.slug} delay={index * 0.04}><ServiceCard service={service} index={index} /></Reveal>)}</div></div></section>
    </>
  );
}

export function ServiceDetails() {
  const { slug } = useParams();
  const [activeImageGallery, setActiveImageGallery] = useState(null);
  const { data: serviceData, loading, error, retry } = useApiResource(`/services/${encodeURIComponent(slug)}`);
  const { data: babyCollectionData, error: babyCollectionError, retry: retryBabyCollections } = useApiResource('/baby-collections?limit=100', slug === 'baby-casting');
  const serviceGallerySlug = ['family-casting', 'sibling-casting'].includes(slug) ? slug : '';
  const { data: serviceGalleryData, error: serviceGalleryError, retry: retryServiceGallery } = useApiResource('/service-gallery?limit=100', Boolean(serviceGallerySlug));
  const service = serviceData ? normalizeService(serviceData) : null;
  const shapeError = !loading && !error && service && (!service.slug || !service.name)
    ? 'The service details are incomplete.'
    : '';
  if (loading || error || shapeError) {
    return <section className="service-detail-hero"><div className="site-container"><ApiStatus loading={loading} error={error || shapeError} onRetry={retry} label="casting service" /></div></section>;
  }
  if (!service) return <NotFoundService />;
  const sourceCollections = Array.isArray(babyCollectionData) ? babyCollectionData : babyCastingCollections;
  const collections = slug === 'baby-casting'
    ? sourceCollections.map((collection) => ({
      ...collection,
      images: collection.images.map((image, index) => ({
        src: babyCollectionImage(collection.folder, image),
        alt: `${collection.title}, design ${index + 1}`,
        caption: `${collection.title} · Design ${index + 1}`,
      })),
    }))
    : [];
  const serviceGallery = slug === 'family-casting'
    ? {
      folder: 'Family Hand Casting',
      filenames: familyCastingImages,
      eyebrow: 'Family casting gallery',
      label: 'Family hand casting',
      title: <>A keepsake for your <em>whole family.</em></>,
      description: 'Explore family hand-casting designs from the studio. Select any image to view it up close.',
    }
    : slug === 'sibling-casting'
      ? {
        folder: 'Sibling Impression Frames',
        filenames: siblingCastingImages,
        eyebrow: 'Sibling casting gallery',
        label: 'Sibling casting',
        title: <>Celebrate a <em>special sibling bond.</em></>,
        description: 'Explore sibling casting designs from the studio. Select any image to view it up close.',
      }
      : null;
  const serviceGalleryImages = serviceGallery
    ? Array.isArray(serviceGalleryData)
      ? serviceGalleryData.filter((item) => item.serviceSlug === serviceGallerySlug).map((item, index) => ({
        src: item.image,
        alt: item.alt || `${serviceGallery.label} design ${index + 1}`,
        caption: `${serviceGallery.label} · Design ${index + 1}`,
      }))
      : getServiceGalleryImages(serviceGallery.folder, serviceGallery.filenames, serviceGallery.label)
    : [];
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.name,
    description: service.description,
    serviceType: service.name,
    provider: {
      '@type': 'LocalBusiness',
      name: 'Freeze Ur Memories',
      url: 'https://www.freezeurmemories.in/',
      areaServed: [
        { '@type': 'City', name: 'Coimbatore' },
        { '@type': 'AdministrativeArea', name: 'Tamil Nadu' },
      ],
    },
  };
  return (
    <>
      <Seo
        title={service.metaTitle || service.name}
        path={`/services/${service.slug}`}
        description={service.metaDescription || service.description}
        keywords={service.metaKeywords}
        schema={schema}
      />
      <section className="service-detail-hero"><div className="site-container service-detail-grid"><div className="service-detail-copy"><Link className="back-link" to="/services"><ArrowLeft size={15} /> All services</Link><span className="eyebrow"><i /> {service.group}</span><h1>{service.name}<br /><em>made to remember.</em></h1><p>{service.description}</p><Link className="button button-dark" to="/booking">Enquire about this casting <ArrowUpRight size={17} /></Link></div><Reveal className="service-detail-photo"><img src={service.image} alt={service.alt} /></Reveal></div></section>
      {slug === 'baby-casting' && <section className="baby-collections section-pad">
        <div className="site-container">
          <ApiStatus error={babyCollectionError} onRetry={retryBabyCollections} label="baby casting collections" />
          <SectionHeading eyebrow="Baby casting collections" title={<>A little keepsake, <em>your way.</em></>} description="Browse baby casting designs by frame style. Open a collection to see every piece in the gallery." />
          <div className="baby-collection-grid">
            {collections.map((collection, index) => {
              const remaining = collection.images.slice(1);
              return <article className="baby-collection-card" key={collection.folder}>
                <div className="baby-collection-heading">
                  <span className="baby-collection-number">{String(index + 1).padStart(2, '0')} / 08</span>
                  <h3>{collection.title}</h3>
                  <span className="baby-collection-count">{collection.images.length} designs</span>
                </div>
                <BabyCollectionCarousel
                  collection={collection}
                  paused={Boolean(activeImageGallery)}
                  onOpen={(imageIndex) => setActiveImageGallery({ images: collection.images, index: imageIndex })}
                />
                {remaining.length > 0 && <details className="baby-collection-more">
                  <summary>Explore all {collection.images.length} designs</summary>
                  <div className="baby-collection-extra">
                    {collection.images.map((image, imageIndex) => <button
                      key={image.src}
                      type="button"
                      className="baby-image-trigger"
                      onClick={() => setActiveImageGallery({ images: collection.images, index: imageIndex })}
                      aria-label={`View ${image.caption}`}
                    >
                      <img src={image.src} alt={image.alt} loading="lazy" decoding="async" />
                      <span className="baby-image-zoom" aria-hidden="true"><ZoomIn size={19} /></span>
                    </button>)}
                  </div>
                </details>}
              </article>;
            })}
          </div>
        </div>
      </section>}
      {serviceGallery && <section className="service-image-gallery section-pad">
        <div className="site-container">
          <ApiStatus error={serviceGalleryError} onRetry={retryServiceGallery} label="service gallery images" />
          <SectionHeading eyebrow={serviceGallery.eyebrow} title={serviceGallery.title} description={serviceGallery.description} />
          <div className="service-image-grid">
            {serviceGalleryImages.map((image, index) => <button
              key={image.src}
              type="button"
              className="service-gallery-image"
              onClick={() => setActiveImageGallery({ images: serviceGalleryImages, index })}
              aria-label={`View ${image.caption}`}
            >
              <img src={image.src} alt={image.alt} loading="lazy" decoding="async" />
              <span className="baby-image-zoom" aria-hidden="true"><ZoomIn size={19} /></span>
            </button>)}
          </div>
        </div>
      </section>}
      <ImageLightbox
        images={activeImageGallery?.images ?? []}
        activeIndex={activeImageGallery?.index ?? null}
        onChange={(index) => setActiveImageGallery((current) => current ? { ...current, index } : current)}
        onClose={() => setActiveImageGallery(null)}
        label={`${service.name} image`}
      />
      <section className="section-pad detail-info"><div className="site-container detail-info-grid"><Reveal><SectionHeading eyebrow={`${service.group} · Coimbatore`} title={<>{service.content.heading}</>} description={service.content.paragraphs[0]} /><p>{service.content.paragraphs[1]}</p><Link className="under-link" to="/booking">Ask about this casting <ArrowUpRight size={15} /></Link></Reveal><Reveal className="detail-note"><h2>{service.content.checklistTitle}</h2><ul>{service.content.checklist.map((item) => <li key={item}>{item}</li>)}</ul></Reveal></div></section>
      <section className="faq-section section-pad"><div className="site-container faq-layout"><Reveal><SectionHeading eyebrow={service.name} title={<>Questions about <em>your casting.</em></>} /></Reveal><Reveal><FaqList items={service.content.faqs} /></Reveal></div></section>
      <section className="simple-cta"><div className="site-container"><p>Want to make this casting yours?</p><Link className="under-link" to="/booking">Send an enquiry <ArrowUpRight size={16} /></Link></div></section>
    </>
  );
}

function BabyCollectionCarousel({ collection, paused, onOpen }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const { images } = collection;
  const currentImage = images[activeIndex];

  useEffect(() => {
    if (images.length < 2 || paused || isHovered || isFocused || prefersReducedMotion) return undefined;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((current) => (current + 1) % images.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [images.length, paused, isHovered, isFocused, prefersReducedMotion]);

  const showImage = (step) => {
    setDirection(Math.sign(step));
    setActiveIndex((current) => (current + step + images.length) % images.length);
  };

  return (
    <div
      className="baby-carousel"
      role="group"
      aria-roledescription="carousel"
      aria-label={`${collection.title} images`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsFocused(false);
      }}
    >
      <div className="baby-collection-preview">
        <button
          type="button"
          className="baby-image-trigger"
          onClick={() => onOpen(activeIndex)}
          aria-label={`View ${currentImage.caption}`}
        >
          <AnimatePresence initial={false} custom={direction}>
            <motion.div
              key={currentImage.src}
              className="baby-carousel-slide"
              custom={direction}
              variants={{
                enter: (slideDirection) => ({
                  x: prefersReducedMotion ? 0 : `${slideDirection * 100}%`,
                  opacity: prefersReducedMotion ? 1 : 0,
                }),
                center: { x: 0, opacity: 1 },
                exit: (slideDirection) => ({
                  x: prefersReducedMotion ? 0 : `${slideDirection * -100}%`,
                  opacity: prefersReducedMotion ? 1 : 0,
                }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: prefersReducedMotion ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] }}
            >
              <img src={currentImage.src} alt={currentImage.alt} loading="lazy" decoding="async" />
            </motion.div>
          </AnimatePresence>
          <span className="baby-image-zoom" aria-hidden="true"><ZoomIn size={19} /></span>
        </button>
        {images.length > 1 && <>
          <div className="baby-carousel-controls">
            <button type="button" onClick={() => showImage(-1)} aria-label={`Previous ${collection.title} image`}><ChevronLeft size={20} /></button>
            <button type="button" onClick={() => showImage(1)} aria-label={`Next ${collection.title} image`}><ChevronRight size={20} /></button>
          </div>
          <span className="baby-carousel-count" aria-hidden="true">{activeIndex + 1} / {images.length}</span>
        </>}
      </div>
    </div>
  );
}

function NotFoundService() {
  return <section className="not-found"><div className="site-container"><span className="eyebrow"><i /> Service not found</span><h1>Let’s find the right <em>keepsake.</em></h1><Link className="button button-dark" to="/services">Browse our services <ArrowUpRight size={16} /></Link></div></section>;
}
