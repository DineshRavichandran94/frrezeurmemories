import { ArrowUpRight } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';

export default function ServiceCard({ service, index = 0 }) {
  const reducedMotion = useReducedMotion();
  const updateSpotlight = (event) => {
    if (reducedMotion || event.pointerType === 'touch') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = ((event.clientX - bounds.left) / bounds.width) * 100;
    const y = ((event.clientY - bounds.top) / bounds.height) * 100;
    event.currentTarget.style.setProperty('--spotlight-x', `${x.toFixed(1)}%`);
    event.currentTarget.style.setProperty('--spotlight-y', `${y.toFixed(1)}%`);
  };
  const resetSpotlight = (event) => {
    event.currentTarget.style.setProperty('--spotlight-x', '50%');
    event.currentTarget.style.setProperty('--spotlight-y', '50%');
  };

  return (
    <article className={`service-card service-card-${index % 3}`}>
      <Link
        to={`/services/${service.slug}`}
        className="service-card-image"
        onPointerMove={updateSpotlight}
        onPointerLeave={resetSpotlight}
        onPointerCancel={resetSpotlight}
      >
        <img src={service.image} alt={service.alt} loading="lazy" />
        <span className="service-index">{String(index + 1).padStart(2, '0')}</span>
        <span className="service-card-arrow"><ArrowUpRight size={19} /></span>
      </Link>
      <div className="service-card-copy">
        <span className="service-group">{service.group}</span>
        <h3><Link to={`/services/${service.slug}`}>{service.name}</Link></h3>
        <p>{service.short}</p>
        <Link className="under-link" to={`/services/${service.slug}`}>See casting details <ArrowUpRight size={15} /></Link>
      </div>
    </article>
  );
}
