import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, Clock3 } from 'lucide-react';
import DOMPurify from 'dompurify';
import Seo from '../components/Seo.jsx';
import Reveal from '../components/Reveal.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import ApiStatus from '../components/ApiStatus.jsx';
import useApiResource from '../hooks/useApiResource.js';

function normalizePost(post) {
  const publishedAt = post.publishedAt || post.date || '';
  const publishedDate = publishedAt && !Number.isNaN(new Date(publishedAt).getTime())
    ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(publishedAt))
    : publishedAt;
  const bodyText = typeof post.body === 'string'
    ? DOMPurify.sanitize(post.body, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }).trim()
    : '';
  const excerptText = post.excerpt || post.shortDescription || post.description || post.intro || bodyText;
  const excerpt = excerptText.length > 220 ? `${excerptText.slice(0, 217).trimEnd()}…` : excerptText;
  return {
    ...post,
    category: post.category && typeof post.category === 'object' ? post.category.name : post.categoryName || post.category || '',
    excerpt,
    image: post.featuredImageUrl || post.featuredImage || post.image || post.imageUrl || '/images/fum/optimized/baby-premium.jpg',
    alt: post.altText || post.alt || post.imageAlt || post.title || '',
    date: publishedDate,
    sections: Array.isArray(post.sections) ? post.sections : [],
    contentHtml: post.sanitizedContent || post.contentHtml || (typeof post.content === 'string' ? post.content : post.body || ''),
  };
}

export function Blog() {
  const { data, loading, error, retry } = useApiResource('/blogs');
  const blogPosts = Array.isArray(data) ? data.map(normalizePost) : [];
  const shapeError = !loading && !error && (!Array.isArray(data) || blogPosts.some((post) => !post.slug || !post.title || !post.excerpt || !post.image))
    ? 'The blog response is missing required article data.'
    : '';

  return (
    <>
      <Seo
        title="Casting Guides and Keepsake Ideas"
        path="/blog"
        description="Read practical guides from Freeze Ur Memories about baby, sibling, family and couple casting keepsakes."
      />
      <section className="inner-hero inner-hero-blog">
        <div className="site-container inner-hero-layout">
          <div className="inner-hero-content">
            <span className="eyebrow"><i /> Studio journal</span>
            <h1>Guides for <em>precious moments.</em></h1>
            <p>Practical ideas for planning a casting, choosing a keepsake finish and preparing for a comfortable family session.</p>
          </div>
          <div className="inner-hero-visual">
            <img src="/images/fum/optimized/baby-premium.jpg" alt="Personalized casting keepsake from Freeze Ur Memories" />
          </div>
        </div>
      </section>

      <section className="section-pad blog-list-section">
        <div className="site-container">
          <Reveal className="section-intro-row">
            <SectionHeading eyebrow="From the studio" title={<>Notes on preserving <em>your story.</em></>} />
          </Reveal>
          <ApiStatus loading={loading} error={error || shapeError} onRetry={retry} label="journal articles" />
          {!loading && !error && !shapeError && blogPosts.length === 0 && <p className="api-status">No published articles are available yet.</p>}
          <div className="blog-grid">
            {blogPosts.map((post, index) => (
              <Reveal as="article" className="blog-card" key={post.slug} delay={index * 0.08}>
                <Link className="blog-card-image" to={`/blog/${post.slug}`} aria-label={`Read ${post.title}`}>
                  <img src={post.image} alt={post.alt} loading="lazy" />
                  <span>{post.category}</span>
                </Link>
                <div className="blog-card-body">
                  <div className="blog-meta">
                    {post.date && <span><CalendarDays size={14} /> {post.date}</span>}
                    {post.readTime && <span><Clock3 size={14} /> {post.readTime}</span>}
                  </div>
                  <h2><Link to={`/blog/${post.slug}`}>{post.title}</Link></h2>
                  <p>{post.excerpt}</p>
                  <Link className="under-link" to={`/blog/${post.slug}`}>Read article <ArrowUpRight size={15} /></Link>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
      <section className="simple-cta">
        <div className="site-container">
          <p>Ready to plan a keepsake for your family?</p>
          <Link className="under-link" to="/contact">Talk to the studio <ArrowRight size={16} /></Link>
        </div>
      </section>
    </>
  );
}

export function BlogDetails() {
  const { slug } = useParams();
  const { data, loading, error, retry } = useApiResource(`/blogs/${encodeURIComponent(slug)}`);
  const { data: postsData, loading: postsLoading, error: postsError, retry: retryPosts } = useApiResource('/blogs');
  const post = data && typeof data === 'object' ? normalizePost(data) : null;
  const blogPosts = Array.isArray(postsData) ? postsData.map(normalizePost) : [];
  const shapeError = !loading && !error && data && (
    !post.slug
    || !post.title
    || !post.excerpt
    || !post.image
    || post.sections.some((section) => !section.heading || !Array.isArray(section.paragraphs))
  )
    ? 'The article response is missing required content.'
    : '';

  if (loading || error || shapeError) {
    return (
      <section className="blog-not-found section-pad">
        <div className="site-container">
          <ApiStatus loading={loading} error={error || shapeError} onRetry={retry} label="journal article" />
          <Link className="under-link" to="/blog"><ArrowLeft size={16} /> Back to the blog</Link>
        </div>
      </section>
    );
  }

  if (!post) {
    return (
      <section className="blog-not-found section-pad">
        <div className="site-container">
          <SectionHeading eyebrow="Article" title={<>This article could <em>not be found.</em></>} />
          <Link className="under-link" to="/blog"><ArrowLeft size={16} /> Back to the blog</Link>
        </div>
      </section>
    );
  }

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    image: `https://www.freezeurmemories.in${post.image}`,
    datePublished: post.publishedAt || undefined,
    author: {
      '@type': 'Organization',
      name: 'Freeze Ur Memories',
    },
  };

  const currentIndex = blogPosts.findIndex((item) => item.slug === post.slug);
  const nextPost = blogPosts.length > 1 && currentIndex >= 0 ? blogPosts[(currentIndex + 1) % blogPosts.length] : null;

  return (
    <>
      <Seo
        title={post.metaTitle || post.title}
        path={`/blog/${post.slug}`}
        description={post.metaDescription || post.excerpt}
        keywords={post.metaKeywords}
        schema={schema}
      />
      <section className="blog-detail-hero">
        <div className="site-container blog-detail-hero-inner">
          <Link className="blog-back" to="/blog"><ArrowLeft size={16} /> Back to blog</Link>
          <div className="blog-detail-heading">
            <span className="eyebrow"><i /> {post.category}</span>
            <h1>{post.title}</h1>
            <div className="blog-meta">
              {post.date && <span><CalendarDays size={14} /> {post.date}</span>}
              {post.readTime && <span><Clock3 size={14} /> {post.readTime}</span>}
            </div>
          </div>
        </div>
      </section>

      <article className="section-pad blog-detail-section">
        <div className="site-container blog-detail-layout">
          {post.sections.length > 0 && <aside className="blog-detail-aside">
            <span>In this article</span>
            {post.sections.map((section) => <a href={`#${section.heading.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} key={section.heading}>{section.heading}</a>)}
          </aside>}
          <div className="blog-detail-content">
            <img className="blog-detail-image" src={post.image} alt={post.alt} />
            {(post.intro || post.excerpt) && <p className="blog-detail-intro">{post.intro || post.excerpt}</p>}
            {post.sections.map((section) => {
              const sectionId = section.heading.toLowerCase().replace(/[^a-z0-9]+/g, '-');
              return (
                <section id={sectionId} key={section.heading}>
                  <h2>{section.heading}</h2>
                  {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                </section>
              );
            })}
            {!post.sections.length && post.contentHtml && <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(post.contentHtml) }} />}
            <div className="blog-detail-cta">
              <div>
                <span className="eyebrow"><i /> Plan your keepsake</span>
                <h2>Questions about a casting?</h2>
              </div>
              <Link className="button button-dark" to="/contact">Contact the studio <ArrowUpRight size={16} /></Link>
            </div>
            <ApiStatus loading={postsLoading} error={postsError} onRetry={retryPosts} label="related articles" />
            {nextPost && <Link className="blog-next" to={`/blog/${nextPost.slug}`}>
              <span>Next article</span><strong>{nextPost.title}</strong><ArrowRight size={18} />
            </Link>}
          </div>
        </div>
      </article>
    </>
  );
}
