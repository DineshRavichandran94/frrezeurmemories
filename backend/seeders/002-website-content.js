import {
  babyCastingCollections,
  blogPosts,
  contact,
  faqs,
  familyCastingImages,
  frameStyles,
  gallery,
  homeVideos,
  navigationLinks,
  pageSections,
  processSteps,
  services,
  siblingCastingImages,
  slides,
  trustItems,
  videos
} from '../src/data/site.js';
import { ContentRecord } from '../src/models/index.js';
import { createContent } from '../src/services/content.js';

function slugify(value) {
  return String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const settings = [
  ['siteName', 'Freeze Ur Memories'],
  ['contactPhone', contact.phone],
  ['phoneLink', contact.phoneLink],
  ['contactEmail', contact.email],
  ['address', contact.city],
  ['whatsapp', contact.whatsapp],
  ['socialLinks', contact.socials],
  ['googleReviewRating', 4.9],
  ['googleReviewCount', 297],
  ['googleReviewsUrl', 'https://www.google.com/maps/search/?api=1&query=Freeze%20Your%20Memories%20Coimbatore'],
  ['toplineMessage', 'Free home service across Tamil Nadu'],
  ['headerCtaText', 'Book your casting'],
  ['headerCtaUrl', '/booking'],
  ['footerDescription', 'Handcrafted 3D casting keepsakes for the moments you never want to let go.'],
  ['footerExploreTitle', 'Explore'],
  ['footerServicesTitle', 'Our services'],
  ['footerContactTitle', 'Get in touch']
];

const pageSeo = [
  { pagePath: '/', title: '3D Casting Studio in Coimbatore', description: 'Freeze Ur Memories creates personalized 3D casting keepsakes for babies, siblings, couples and families in Coimbatore and across Tamil Nadu.' },
  { pagePath: '/about', title: 'About Our Studio', description: 'Meet Freeze Ur Memories, a Coimbatore 3D casting and impression studio creating keepsakes for families.' },
  { pagePath: '/booking', title: 'Book a Casting', description: 'Enquire about a personalized baby, kids, sibling, pet, couple or family 3D casting with Freeze Ur Memories in Coimbatore.' },
  { pagePath: '/how-it-works', title: 'How 3D Casting Works', description: 'Learn how to plan a personalized 3D casting keepsake with Freeze Ur Memories in Coimbatore, from choosing a session to confirming the finished design.' },
  { pagePath: '/faqs', title: '3D Casting FAQs', description: 'Answers about baby, kids, sibling, pet, couple and family 3D casting, home service, keepsake options and booking with Freeze Ur Memories.' },
  { pagePath: '/services', title: '3D Casting Services', description: 'Explore baby, kids, sibling, pet, couple and family 3D casting services from Freeze Ur Memories in Coimbatore.' },
  { pagePath: '/gallery', title: 'Casting Gallery', description: 'View baby, sibling, couple and family 3D casting examples from the Freeze Ur Memories portfolio.' },
  { pagePath: '/blog', title: 'Casting Guides and Keepsake Ideas', description: 'Read practical guides from Freeze Ur Memories about baby, sibling, family and couple casting keepsakes.' },
  { pagePath: '/contact', title: 'Contact & Booking', description: 'Enquire about baby, kids, sibling, pet, couple and family casting or arrange a home visit with Freeze Ur Memories.' }
];

const records = [
  ...services.map((item, sortOrder) => ({ resource: 'services', item: { ...item, sortOrder }, slug: item.slug })),
  ...slides.map((item, sortOrder) => ({ resource: 'banners', item: { ...item, sortOrder }, slug: slugify(item.label) })),
  ...faqs.map((item, index) => ({ resource: 'faqs', item: { ...item, sortOrder: index }, slug: `${slugify(item.question)}-${index + 1}` })),
  ...gallery.map((item, index) => ({ resource: 'gallery', item: { ...item, sortOrder: index }, slug: `${slugify(item.title)}-${index + 1}` })),
  ...blogPosts.map((item) => ({ resource: 'blogs', item, slug: item.slug })),
  ...processSteps.map((item, index) => ({ resource: 'process-steps', item: { ...item, sortOrder: index }, slug: `step-${Number(item.number)}` })),
  ...frameStyles.map((item, index) => ({ resource: 'frame-styles', item: { ...item, sortOrder: index }, slug: slugify(item.name) })),
  ...videos.map((item, index) => ({
    resource: 'videos',
    item: { title: item.title, videoId: item.id, sortOrder: index },
    slug: `video-${slugify(item.id)}`
  })),
  ...homeVideos.map((item, index) => ({
    resource: 'home-videos',
    item: { ...item, sortOrder: index },
    slug: `home-${slugify(item.videoId)}`
  })),
  ...trustItems.map((item, index) => ({ resource: 'trust-items', item: { ...item, sortOrder: index }, slug: slugify(item.title) })),
  ...babyCastingCollections.map((item, index) => ({
    resource: 'baby-collections',
    item: { ...item, sortOrder: index },
    slug: slugify(item.folder)
  })),
  ...[
    ['family-casting', 'Family Hand Casting', familyCastingImages],
    ['sibling-casting', 'Sibling Impression Frames', siblingCastingImages]
  ].flatMap(([serviceSlug, folder, images]) => images.map((filename, index) => ({
    resource: 'service-gallery',
    item: {
      title: `${serviceSlug === 'family-casting' ? 'Family hand casting' : 'Sibling casting'} · Design ${index + 1}`,
      serviceSlug,
      image: `/images/fum/${encodeURI(folder)}/${encodeURI(filename)}`,
      alt: `${serviceSlug === 'family-casting' ? 'Family hand casting' : 'Sibling casting'} design ${index + 1}`,
      sortOrder: index
    },
    slug: `${serviceSlug}-${slugify(filename)}-${index + 1}`
  }))),
  ...navigationLinks.map((item, index) => ({
    resource: 'navigation-links',
    item,
    slug: `${item.location}-${slugify(item.title)}-${index + 1}`
  })),
  ...pageSeo.map((item) => ({
    resource: 'page-seo',
    item,
    slug: `seo-${slugify(item.pagePath === '/' ? 'home' : item.pagePath)}`
  })),
  ...pageSections.map((item, sortOrder) => ({
    resource: 'page-sections',
    item: { ...item, sortOrder },
    slug: item.slug
  })),
  ...settings.map(([key, value]) => ({
    resource: 'site-settings',
    item: { key, value },
    slug: `site-${slugify(key)}`
  }))
];

export async function up() {
  let inserted = 0;
  for (const { resource, item, slug } of records) {
    const existing = await ContentRecord.findOne({ where: { resource, slug } });
    if (existing) continue;
    await createContent(resource, { ...item, slug, status: 'published' }, null);
    inserted += 1;
  }
  console.info(`Seeded ${inserted} existing website content records.`);
}
