import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import Seo from '../components/Seo.jsx';

export default function NotFound() {
  return <><Seo title="Page not found" path="/404" /><section className="not-found"><div className="site-container"><span className="eyebrow"><i /> 404 · Page not found</span><h1>This page seems to have <em>drifted away.</em></h1><p>Let’s bring you back to the memories.</p><Link className="button button-dark" to="/">Return home <ArrowUpRight size={16} /></Link></div></section></>;
}
