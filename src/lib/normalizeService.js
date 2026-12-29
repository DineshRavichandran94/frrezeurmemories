export function normalizeService(service) {
  const category = service.category;
  const name = service.name || service.serviceName || '';
  const description = service.description || service.detailedDescription || '';
  const content = service.content || service.pageContent || {};
  return {
    ...service,
    slug: service.slug || service.serviceSlug,
    name,
    short: service.short || service.shortDescription || service.description || '',
    description,
    image: service.image || service.coverImageUrl || service.coverImage || service.imageUrl || '',
    alt: service.alt || service.altText || service.imageAlt || name,
    group: service.group || (category && typeof category === 'object' ? category.name : service.categoryName || category) || '',
    content: {
      ...content,
      heading: content.heading || name,
      paragraphs: Array.isArray(content.paragraphs) ? content.paragraphs : [description].filter(Boolean),
      checklistTitle: content.checklistTitle || 'What to know before you book',
      checklist: Array.isArray(content.checklist) ? content.checklist : [],
      faqs: Array.isArray(content.faqs) ? content.faqs : [],
    },
  };
}
