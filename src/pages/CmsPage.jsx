import DOMPurify from 'dompurify';
import { Link, useParams } from 'react-router-dom';
import ApiStatus from '../components/ApiStatus.jsx';
import Seo from '../components/Seo.jsx';
import useApiResource from '../hooks/useApiResource.js';

export default function CmsPage() {
  const { slug } = useParams();
  const { data, loading, error, retry } = useApiResource(`/pages/${encodeURIComponent(slug)}`);
  if (loading || error) {
    return <section className="section-pad"><div className="site-container"><ApiStatus loading={loading} error={error} onRetry={retry} label="website page" /></div></section>;
  }
  if (!data) {
    return <section className="not-found"><div className="site-container"><span className="eyebrow"><i /> Page not found</span><h1>This page could <em>not be found.</em></h1><Link className="button button-dark" to="/">Back to home</Link></div></section>;
  }

  return (
    <>
      <Seo
        title={data.metaTitle || data.title}
        description={data.metaDescription || data.description}
        keywords={data.metaKeywords}
        path={`/pages/${data.slug}`}
      />
      <article className="section-pad">
        <div className="site-container blog-detail-content">
          <h1>{data.title}</h1>
          <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(data.body || '') }} />
        </div>
      </article>
    </>
  );
}
