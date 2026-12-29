import { Link } from 'react-router-dom';
import { ArrowUpRight, Facebook, Instagram, Mail, MapPin, Phone, Youtube } from 'lucide-react';
import { useSiteSettings } from '../context/SiteSettingsContext.jsx';
import useApiResource from '../hooks/useApiResource.js';
import { navigationLinks as defaultNavigationLinks } from '../data/site.js';

export default function Footer() {
  const { settings } = useSiteSettings();
  const { data } = useApiResource('/navigation-links');
  const socialIcons = { Facebook, YouTube: Youtube, Instagram };
  const links = Array.isArray(data) ? data : defaultNavigationLinks;
  const exploreLinks = links.filter((item) => item.location === 'footer-explore');
  const serviceLinks = links.filter((item) => item.location === 'footer-services');
  const renderLink = (item) => item.url.startsWith('http')
    ? <a key={item.id || item.url} href={item.url} target="_blank" rel="noreferrer">{item.title}</a>
    : <Link key={item.id || item.url} to={item.url}>{item.title}</Link>;
  return (
    <footer className="site-footer">
      <div className="site-container footer-grid">
        <div className="footer-about">
          <Link to="/" aria-label={`${settings.siteName || 'Freeze Ur Memories'} home`}><img src="/images/images_logo.png" alt={settings.siteName || 'Freeze Ur Memories'} /></Link>
          <p>{settings.footerDescription || 'Handcrafted 3D casting keepsakes for the moments you never want to let go.'}</p>
          <div className="footer-socials">
            {settings.socials.map(({ name, url }) => {
              const Icon = socialIcons[name];
              return Icon && url ? <a className="footer-social" key={name} href={url} aria-label={name} target="_blank" rel="noreferrer"><Icon size={16} /></a> : null;
            })}
          </div>
        </div>
        <div>
          <h3>{settings.footerExploreTitle || 'Explore'}</h3>
          {exploreLinks.map(renderLink)}
        </div>
        <div>
          <h3>{settings.footerServicesTitle || 'Our services'}</h3>
          {serviceLinks.map(renderLink)}
        </div>
        <div className="footer-contact">
          <h3>{settings.footerContactTitle || 'Get in touch'}</h3>
          <p><MapPin size={15} />{settings.city}</p>
          <a href={`tel:${settings.phoneLink}`}><Phone size={15} />{settings.phone}</a>
          <a href={`mailto:${settings.email}`}><Mail size={15} />{settings.email}</a>
          {settings.whatsapp && <a className="footer-book" href={settings.whatsapp} target="_blank" rel="noreferrer">Chat on WhatsApp <ArrowUpRight size={15} /></a>}
        </div>
      </div>
      <div className="site-container footer-bottom">
        <span>© {new Date().getFullYear()} {settings.siteName || 'Freeze Ur Memories'}. All rights reserved.</span>
        <a href="#top">Back to top ↑</a>
      </div>
    </footer>
  );
}
