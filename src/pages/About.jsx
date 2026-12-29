import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import Seo from '../components/Seo.jsx';
import Reveal from '../components/Reveal.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import EditableHeading from '../components/EditableHeading.jsx';
import { useSiteSection } from '../context/SiteSettingsContext.jsx';

export default function About() {
  const hero = useSiteSection('about-hero', {
    eyebrow: 'About Freeze Ur Memories',
    heading: '3D casting keepsakes\nfrom Coimbatore.',
    emphasis: 'from Coimbatore.',
    description: 'Since 2018, our studio has made personalized impressions for babies, couples and families.',
    image: '/images/fum/optimized/baby-single.jpg',
    alt: 'Handcrafted baby hand and foot casting',
    buttonText: 'Book your casting',
    buttonUrl: '/booking',
  });
  const story = useSiteSection('about-story', {
    eyebrow: 'Our approach',
    heading: 'Memories, made tangible.',
    emphasis: 'tangible.',
    paragraphs: [
      'Freeze Ur Memories is a Coimbatore-based 3D casting and impression studio. Since 2018, we have helped families preserve meaningful moments—from tiny baby hands and feet to the connection shared by couples, siblings and families.',
      'Each casting is approached with care and shaped around the people it represents. We offer home service across Tamil Nadu and work with customers on personalized designs.',
      'We believe the process should feel as considered as the keepsake itself: thoughtful, personal and comfortable for your family.',
    ],
    image: '/images/fum/optimized/family-casting.jpg',
    alt: 'Family keepsake from the Freeze Ur Memories casting portfolio',
    buttonText: 'Talk to our studio',
    buttonUrl: '/contact',
  });
  const valuesHeading = useSiteSection('about-values', {
    eyebrow: 'The Freeze Ur Memories experience',
    heading: 'Care in every little detail.',
    emphasis: 'little detail.',
  });
  const valueCards = [
    useSiteSection('about-value-personal', { heading: 'Made personal', description: 'Share the moment you want to remember and discuss a design that feels like yours.' }),
    useSiteSection('about-value-doorstep', { heading: 'At your doorstep', description: 'Home casting service is available across Tamil Nadu. Contact the studio to confirm your area.' }),
    useSiteSection('about-value-care', { heading: 'Handled with care', description: 'Our team takes a considerate approach to baby, kids, sibling, pet, couple and family casting sessions.' }),
  ];
  const cta = useSiteSection('about-cta', {
    description: 'Your memory starts with a conversation.',
    buttonText: 'Plan your casting',
    buttonUrl: '/booking',
  });

  return (
    <>
      <Seo title="About Our Studio" path="/about" description="Meet Freeze Ur Memories, a Coimbatore 3D casting and impression studio creating keepsakes for families." />
      <section className="inner-hero">
        <div className="site-container inner-hero-layout">
          <div className="inner-hero-content"><span className="eyebrow"><i /> {hero.eyebrow}</span><h1><EditableHeading text={hero.heading} emphasis={hero.emphasis} /></h1><p>{hero.description}</p><Link className="button button-dark" to={hero.buttonUrl}>{hero.buttonText} <ArrowUpRight size={17} /></Link></div>
          <div className="inner-hero-visual"><img src={hero.image} alt={hero.alt} /></div>
        </div>
      </section>
      <section className="section-pad">
        <div className="site-container story-grid">
          <Reveal className="story-image"><img src={story.image} alt={story.alt} /></Reveal>
          <Reveal className="story-copy"><SectionHeading eyebrow={story.eyebrow} title={<EditableHeading text={story.heading} emphasis={story.emphasis} />} />{(Array.isArray(story.paragraphs) ? story.paragraphs : []).map((paragraph, index) => <p key={`${index}-${paragraph}`}>{paragraph}</p>)}<Link className="button button-dark" to={story.buttonUrl}>{story.buttonText} <ArrowUpRight size={17} /></Link></Reveal>
        </div>
      </section>
      <section className="studio-values section-pad">
        <div className="site-container">
          <Reveal><SectionHeading centered eyebrow={valuesHeading.eyebrow} title={<EditableHeading text={valuesHeading.heading} emphasis={valuesHeading.emphasis} />} /></Reveal>
          <div className="value-grid">
            {valueCards.map((value, index) => <Reveal key={value.slug || value.heading} delay={index * 0.08}><span>{String(index + 1).padStart(2, '0')}</span><h3>{value.heading}</h3><p>{value.description}</p></Reveal>)}
          </div>
        </div>
      </section>
      <section className="simple-cta"><div className="site-container"><p>{cta.description}</p><Link className="under-link" to={cta.buttonUrl}>{cta.buttonText} <ArrowUpRight size={16} /></Link></div></section>
    </>
  );
}
