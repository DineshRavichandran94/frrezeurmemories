import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Menu, X } from 'lucide-react';
import ApiStatus from './ApiStatus.jsx';
import useApiResource from '../hooks/useApiResource.js';
import { normalizeService } from '../lib/normalizeService.js';
import { SiteSettingsStatus, useSiteSettings } from '../context/SiteSettingsContext.jsx';
import { navigationLinks as defaultNavigationLinks } from '../data/site.js';

function ServiceMenu({ close, services, loading, error, retry }) {
  const groups = [...new Set(services.map((service) => service.group || 'Casting services'))];
  return (
    <motion.div
      className="mega-menu"
      id="services-mega-menu"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.18 }}
    >
      <ApiStatus loading={loading} error={error} onRetry={retry} label="casting services" />
      {!loading && !error && services.length === 0 && <p className="api-status">No casting services are available yet.</p>}
      {groups.map((group) => (
        <div className="mega-column" key={group}>
          <p className="eyebrow">{group}</p>
          {services.filter((service) => (service.group || 'Casting services') === group).map((service) => (
            <Link key={service.slug} to={`/services/${service.slug}`} onClick={close}>
              <strong>{service.name}</strong><span>{service.short || service.description}</span>
            </Link>
          ))}
        </div>
      ))}
      <Link to="/gallery" className="mega-feature" onClick={close}>
        <img src="/images/fum/optimized/family-casting.jpg" alt="Family casting example" />
        <span><small>Explore our work</small><strong>Memories made tangible <ArrowUpRight size={16} /></strong></span>
      </Link>
    </motion.div>
  );
}

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [servicesPinned, setServicesPinned] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';
  const { settings, error: settingsError } = useSiteSettings();
  const { data: serviceData, loading: servicesLoading, error: servicesError, retry: retryServices } = useApiResource('/services');
  const { data: navigationData } = useApiResource('/navigation-links');
  const headerLinks = (Array.isArray(navigationData) ? navigationData : defaultNavigationLinks)
    .filter((item) => item.location === 'header');
  const services = Array.isArray(serviceData) ? serviceData.map(normalizeService) : [];
  const serviceShapeError = !servicesLoading && !servicesError && (
    !Array.isArray(serviceData) || services.some((service) => !service.id || !service.slug || !service.name)
  ) ? 'The service list is missing required details.' : '';

  useEffect(() => {
    const updateScrollState = () => setScrolled(window.scrollY > 24);
    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('nav-open', mobileOpen);
    return () => document.body.classList.remove('nav-open');
  }, [mobileOpen]);

  const closeMenu = () => {
    setMobileOpen(false);
    setServicesOpen(false);
    setServicesPinned(false);
  };

  const toggleServices = () => {
    if (servicesPinned) {
      setServicesOpen(false);
      setServicesPinned(false);
    } else {
      setServicesOpen(true);
      setServicesPinned(true);
    }
  };

  return (
    <>
      <div className={`topline${isHome ? ' topline-home' : ''}`}>
        <div className="site-container flex h-full items-center justify-between">
          <div className="flex items-center gap-6">
            <a href={`tel:${settings.phoneLink}`}>{settings.phone}</a>
            <a href={`mailto:${settings.email}`} className="hidden sm:inline">{settings.email}</a>
          </div>
          {settingsError
            ? <SiteSettingsStatus label="studio contact settings" />
            : <span>{settings.toplineMessage || 'Free home service across Tamil Nadu'}</span>}
        </div>
      </div>
      <header className={`site-header${isHome ? ' site-header-home' : ''}${scrolled ? ' is-scrolled' : ''}`}>
        <div className="site-container nav-row">
          <Link to="/" className="brand" aria-label="Freeze Ur Memories home" onClick={closeMenu}>
            <img src="/images/images_logo.png" alt="" />
            <span className="brand-copy"><strong>{!settings.siteName || settings.siteName === 'Freeze Ur Memories' ? <>Freeze <em>Ur</em> Memories</> : settings.siteName}</strong><small>Baby casting keepsakes</small></span>
          </Link>
          <button className="mobile-toggle" type="button" aria-label={mobileOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileOpen} aria-controls="main-navigation" onClick={() => setMobileOpen((open) => !open)}>
            {mobileOpen ? <X /> : <Menu />}
          </button>
          <nav id="main-navigation" className={`main-nav ${mobileOpen ? 'is-open' : ''}`} aria-label="Main navigation">
            {headerLinks.map((item) => item.url === '/services'
              ? <div
                className="nav-dropdown"
                key={item.id || item.url}
                onMouseEnter={() => { if (window.innerWidth > 850) setServicesOpen(true); }}
                onMouseLeave={() => { if (!servicesPinned) setServicesOpen(false); }}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setServicesOpen(false);
                    setServicesPinned(false);
                  }
                }}
              >
                <button type="button" aria-expanded={servicesOpen} aria-haspopup="true" onClick={toggleServices} onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    setServicesOpen(false);
                    setServicesPinned(false);
                  }
                }}>
                  {item.title} <ArrowDown size={13} />
                </button>
                <AnimatePresence>{servicesOpen && <ServiceMenu close={closeMenu} services={services} loading={servicesLoading} error={servicesError || serviceShapeError} retry={retryServices} />}</AnimatePresence>
              </div>
              : item.url.startsWith('http')
                ? <a key={item.id || item.url} href={item.url} onClick={closeMenu} target="_blank" rel="noreferrer">{item.title}</a>
                : <NavLink key={item.id || item.url} to={item.url} end={item.url === '/'} onClick={closeMenu}>{item.title}</NavLink>)}
            <Link className="mobile-book" to="/booking" onClick={closeMenu}>Book your casting <ArrowUpRight size={16} /></Link>
          </nav>
          <Link className="header-cta" to={settings.headerCtaUrl || '/booking'}>{settings.headerCtaText || 'Book your casting'} <ArrowUpRight size={16} /></Link>
        </div>
      </header>
    </>
  );
}
