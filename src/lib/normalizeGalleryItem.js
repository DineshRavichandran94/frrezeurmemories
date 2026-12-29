export function normalizeGalleryItem(item) {
  return {
    ...item,
    image: item.image || item.imageUrl || item.url || (Array.isArray(item.images) ? item.images[0] : ''),
    title: item.title || item.caption || '',
    alt: item.alt || item.altText || item.imageAlt || item.title || item.caption || '',
    category: item.category && typeof item.category === 'object'
      ? item.category.name
      : item.categoryName || item.category || 'Other',
  };
}
