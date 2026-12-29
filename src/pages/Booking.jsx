import { ArrowUpRight, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import BookingForm from '../components/BookingForm.jsx';
import Seo from '../components/Seo.jsx';
import { useSiteSettings } from '../context/SiteSettingsContext.jsx';

export default function Booking() {
  const { settings } = useSiteSettings();
  const studioCity = settings.city.split(',')[0];
  return (
    <>
      <Seo
        title="Book a Casting"
        path="/booking"
        description="Enquire about a personalized baby, kids, sibling, pet, couple or family 3D casting with Freeze Ur Memories in Coimbatore."
      />
      <section className="booking-hero">
        <div className="site-container booking-layout">
          <div className="booking-intro">
            <span className="eyebrow"><i /> A keepsake, made personal</span>
            <h1>Let’s make this<br />moment <em>last.</em></h1>
            <p>Tell us what you’d love to preserve. We’ll help you plan a thoughtful casting session for your family.</p>
            <div className="booking-location"><MapPin size={17} /> {studioCity} studio · Home service across Tamil Nadu</div>
            <a className="booking-phone" href={`tel:${settings.phoneLink}`}>
              <Phone size={16} /> Prefer to speak? <strong>{settings.phone}</strong>
            </a>
          </div>
          <div className="booking-form-panel" id="booking">
            <div className="booking-form-heading">
              <span className="eyebrow"><i /> Request your appointment</span>
              <h2>What would you like to remember?</h2>
              <p>Choose an available time and send your request. The studio will confirm your appointment.</p>
            </div>
            <BookingForm mode="booking" />
          </div>
        </div>
      </section>
      <section className="booking-guidance">
        <div className="site-container booking-guidance-inner">
          <div className="booking-guidance-image">
            <img src="/images/fum/optimized/family-casting.jpg" alt="Family hand casting keepsake made by Freeze Ur Memories" loading="lazy" />
          </div>
          <div className="booking-guidance-copy">
            <span className="eyebrow"><i /> A little guidance</span>
            <h2>Start with the <em>details that matter.</em></h2>
            <p>Choose a casting service, share your city and preferred date, then add any questions about the session or keepsake. The studio can confirm availability, home-service coverage and current design options with you.</p>
            <Link className="under-link" to="/how-it-works">See how casting works <ArrowUpRight size={16} /></Link>
          </div>
        </div>
      </section>
    </>
  );
}