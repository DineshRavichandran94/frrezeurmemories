import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import Reveal from '../components/Reveal.jsx';
import BookingForm from '../components/BookingForm.jsx';
import { SiteSettingsStatus, useSiteSettings } from '../context/SiteSettingsContext.jsx';

export default function Contact() {
  const { settings } = useSiteSettings();
  const studioCity = settings.city.split(',')[0];
  return (
    <>
      <Seo title="Contact & Booking" path="/contact" description="Enquire about baby, kids, sibling, pet, couple and family casting or arrange a home visit with Freeze Ur Memories." />
      <section className="inner-hero inner-hero-contact"><div className="site-container inner-hero-layout">
        <div className="inner-hero-content"><span className="eyebrow"><i /> Book a casting</span><h1>3D casting in<br /><em>{studioCity}.</em></h1><p>Send your enquiry to arrange a studio appointment or ask about home service across Tamil Nadu.</p><Link className="button button-dark" to="#booking">Book your casting <ArrowUpRight size={17} /></Link></div>
        <div className="inner-hero-visual"><img src="/images/fum/optimized/butterfly-frame.jpg" alt="Baby casting in a butterfly-themed frame" /></div>
      </div></section>
      <section className="section-pad contact-section" id="booking"><div className="site-container contact-layout">
        <Reveal className="contact-intro"><SectionHeading eyebrow="Get in touch" title={<>A personal keepsake <em>starts here.</em></>} description="Tell us what you’d like to preserve. We’ll help you discuss the service, location and next steps." /><div className="contact-details"><a href={`tel:${settings.phoneLink}`}><span><Phone size={18} /></span><div><small>Call our studio</small><strong>{settings.phone}</strong></div></a><a href={`mailto:${settings.email}`}><span><Mail size={18} /></span><div><small>Email us</small><strong>{settings.email}</strong></div></a><div><span><MapPin size={18} /></span><div><small>Studio location</small><strong>{settings.city}</strong></div></div></div><SiteSettingsStatus label="studio contact settings" /><p className="contact-service-note">Free home service is advertised across Tamil Nadu. Please contact us to confirm availability in your area.</p></Reveal>
        <Reveal><BookingForm /></Reveal>
      </div></section>
    </>
  );
}
