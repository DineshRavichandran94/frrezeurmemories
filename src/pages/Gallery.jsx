import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import Seo from '../components/Seo.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import Reveal from '../components/Reveal.jsx';
import GalleryGrid from '../components/GalleryGrid.jsx';
import VideoGallery from '../components/VideoGallery.jsx';

export default function Gallery() {
  return (
    <>
      <Seo title="Casting Gallery" path="/gallery" description="View baby, sibling, couple and family 3D casting examples from the Freeze Ur Memories portfolio." />
      <section className="inner-hero inner-hero-gallery"><div className="site-container inner-hero-layout">
        <div className="inner-hero-content"><span className="eyebrow"><i /> Studio portfolio</span><h1>3D casting work<br /><em>from our studio.</em></h1><p>See baby, sibling, couple and family keepsakes made by Freeze Ur Memories.</p><Link className="button button-dark" to="/booking">Book your casting <ArrowUpRight size={17} /></Link></div>
        <div className="inner-hero-visual"><img src="/images/fum/optimized/led-frame.jpg" alt="Casting keepsake in an LED light frame" /></div>
      </div></section>
      <section className="section-pad portfolio-section"><div className="site-container"><Reveal><SectionHeading eyebrow="The portfolio" title={<>A gallery of <em>meaningful details.</em></>} description="Explore examples from our baby, sibling, couple and family casting work." /></Reveal><GalleryGrid /></div></section>
      <VideoGallery />
    </>
  );
}
