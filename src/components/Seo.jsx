import { Helmet } from 'react-helmet-async';
import { useSiteSettings } from '../context/SiteSettingsContext.jsx';
import useApiResource from '../hooks/useApiResource.js';

const origin = (import.meta.env.VITE_SITE_URL || 'https://www.freezeurmemories.in').replace(/\/$/, '');

export default function Seo({ title, description, keywords, path = '/', schema }) {
  const { settings } = useSiteSettings();
  const { data: seoData } = useApiResource('/page-seo?limit=100');
  const pageSeo = Array.isArray(seoData) ? seoData.find((item) => item.pagePath === path) : null;
  const siteName = settings.siteName || 'Freeze Ur Memories';
  const resolvedTitle = pageSeo?.metaTitle || pageSeo?.title || title;
  const pageTitle = resolvedTitle
    ? `${resolvedTitle} | ${siteName}`
    : settings.seoTitle || `${siteName} | 3D Casting Studio in Coimbatore`;
  const pageDescription = pageSeo?.metaDescription || pageSeo?.description || description || settings.seoDescription || settings.siteDescription ||
    'Freeze Ur Memories creates personalized 3D casting keepsakes for babies, siblings, couples and families in Coimbatore and across Tamil Nadu.';
  const pageKeywords = pageSeo?.metaKeywords || keywords;
  const image = pageSeo?.image || '/images/fum/optimized/family-casting.jpg';

  return (
    <Helmet>
      <title>{pageTitle}</title>
      <meta name="description" content={pageDescription} />
      {pageKeywords && <meta name="keywords" content={pageKeywords} />}
      <link rel="canonical" href={`${origin}${path}`} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDescription} />
      <meta property="og:url" content={`${origin}${path}`} />
      <meta property="og:image" content={image.startsWith('http') ? image : `${origin}${image}`} />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={pageDescription} />
      <meta name="twitter:image" content={image.startsWith('http') ? image : `${origin}${image}`} />
      <meta name="twitter:card" content="summary_large_image" />
      {schema && <script type="application/ld+json">{JSON.stringify(schema)}</script>}
    </Helmet>
  );
}
