import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import { useSiteSettings } from './context/SiteSettingsContext.jsx';

const Home = lazy(() => import('./pages/Home.jsx'));
const About = lazy(() => import('./pages/About.jsx'));
const Booking = lazy(() => import('./pages/Booking.jsx'));
const HowItWorks = lazy(() => import('./pages/HowItWorks.jsx'));
const FAQs = lazy(() => import('./pages/FAQs.jsx'));
const Gallery = lazy(() => import('./pages/Gallery.jsx'));
const Contact = lazy(() => import('./pages/Contact.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
const Services = lazy(() => import('./pages/Services.jsx').then((module) => ({ default: module.Services })));
const ServiceDetails = lazy(() => import('./pages/Services.jsx').then((module) => ({ default: module.ServiceDetails })));
const Blog = lazy(() => import('./pages/Blog.jsx').then((module) => ({ default: module.Blog })));
const BlogDetails = lazy(() => import('./pages/Blog.jsx').then((module) => ({ default: module.BlogDetails })));
const CmsPage = lazy(() => import('./pages/CmsPage.jsx'));

function RouteEffects() {
  const location = useLocation();
  useEffect(() => {
    if (location.hash) {
      const target = document.querySelector(location.hash);
      target?.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0 });
    }
  }, [location.pathname, location.hash]);
  return null;
}

function MobileBookingBar() {
  const location = useLocation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(false);
    document.body.classList.remove('mobile-booking-visible');
    const main = document.querySelector('main');
    if (!main) return undefined;

    let intersectionObserver;
    let currentHero = null;
    const observeHero = () => {
      const hero = main.querySelector('.hero-section, .inner-hero, .service-detail-hero, .not-found');
      if (!hero || hero === currentHero) return;
      currentHero = hero;
      intersectionObserver?.disconnect();
      if (!('IntersectionObserver' in window)) {
        setVisible(true);
        document.body.classList.add('mobile-booking-visible');
        return;
      }
      intersectionObserver = new IntersectionObserver(([entry]) => {
        const nextVisible = !entry.isIntersecting;
        setVisible(nextVisible);
        document.body.classList.toggle('mobile-booking-visible', nextVisible);
      });
      intersectionObserver.observe(hero);
    };

    const mutationObserver = new MutationObserver(() => {
      observeHero();
    });
    mutationObserver.observe(main, { childList: true, subtree: true });
    observeHero();
    return () => {
      mutationObserver.disconnect();
      intersectionObserver?.disconnect();
      document.body.classList.remove('mobile-booking-visible');
    };
  }, [location.pathname]);

  return visible ? <Link to="/booking" className="mobile-booking-bar">Book your casting <ArrowUpRight size={18} /></Link> : null;
}

export default function App() {
  const { settings } = useSiteSettings();
  return (
    <>
      <div id="top" />
      <RouteEffects />
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header />
      <main id="main-content">
        <Suspense fallback={<div className="route-loading" role="status">Loading page…</div>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/booking" element={<Booking />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/faqs" element={<FAQs />} />
            <Route path="/services" element={<Services />} />
            <Route path="/services/:slug" element={<ServiceDetails />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogDetails />} />
            <Route path="/pages/:slug" element={<CmsPage />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <MobileBookingBar />
      {settings.whatsapp && <a href={settings.whatsapp} className="whatsapp-float" target="_blank" aria-label="Chat with Freeze Ur Memories on WhatsApp" rel="noreferrer"><img src="/images/wat.png" alt="" aria-hidden="true" /></a>}
    </>
  );
}
