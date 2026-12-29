import { Op } from 'sequelize';
import { ContentRecord } from '../models/index.js';
import { AppError, pagination } from '../utils/http.js';

export const contentContracts = {
  categories: { required: ['name'], title: 'name' },
  services: { required: ['name', 'description'], title: 'name' },
  gallery: { required: ['title'], title: 'title' },
  'blog-categories': { required: ['name'], title: 'name' },
  tags: { required: ['name'], title: 'name' },
  blogs: { required: ['title'], title: 'title' },
  banners: { required: [], title: 'title' },
  testimonials: { required: ['name', 'quote'], title: 'name' },
  faqs: { required: ['question', 'answer'], title: 'question' },
  pages: { required: ['title', 'body'], title: 'title' },
  'site-settings': { required: ['key', 'value'], title: 'key' },
  'process-steps': { required: ['title', 'summary'], title: 'title' },
  'frame-styles': { required: ['name', 'detail'], title: 'name' },
  videos: { required: ['title', 'videoId'], title: 'title' },
  'home-videos': { required: ['title', 'videoId'], title: 'title' },
  'trust-items': { required: ['title', 'detail', 'icon'], title: 'title' },
  'baby-collections': { required: ['title', 'folder', 'images'], title: 'title' },
  'service-gallery': { required: ['title', 'serviceSlug', 'image'], title: 'title' },
  'navigation-links': { required: ['title', 'url', 'location'], title: 'title' },
  'page-seo': { required: ['pagePath', 'title', 'description'], title: 'title' },
  'page-sections': { required: ['title', 'page', 'section'], title: 'title' },
  availability: { required: ['serviceId', 'date', 'startTime', 'capacity'], title: 'date' },
  media: { required: ['url', 'mimeType', 'size'], title: 'title' }
};

const fieldValidators = {
  serviceId: (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0,
  capacity: (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0 && Number(value) <= 1000,
  startTime: (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value),
  imageUrl: (value) => typeof value === 'string' && value.length <= 2048 && (/^https?:\/\//i.test(value) || (value.startsWith('/') && !value.startsWith('//'))),
  image: (value) => typeof value === 'string' && value.length <= 2048 && (/^https?:\/\//i.test(value) || (value.startsWith('/') && !value.startsWith('//'))),
  url: (value) => typeof value === 'string' && value.length <= 2048 && (/^https?:\/\//i.test(value) || (value.startsWith('/') && !value.startsWith('//'))),
  buttonUrl: (value) => typeof value === 'string' && value.length <= 2048 && (/^https?:\/\//i.test(value) || /^(mailto|tel):[^\s]+$/i.test(value) || (value.startsWith('/') && !value.startsWith('//'))),
  videoId: (value) => typeof value === 'string' && /^[A-Za-z0-9_-]{11}$/.test(value),
  serviceSlug: (value) => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value),
  pagePath: (value) => typeof value === 'string' && /^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)*)?$/.test(value),
  body: (value) => typeof value === 'string' && value.length <= 200000,
  description: (value) => typeof value === 'string' && value.length <= 20000,
  email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
};
const isIsoDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
};
const publicSettingKeys = new Set([
  'siteName', 'siteDescription', 'contactEmail', 'contactPhone', 'address', 'socialLinks',
  'seoTitle', 'seoDescription', 'logoUrl', 'faviconUrl', 'currency', 'timeZone', 'phoneLink', 'whatsapp',
  'googleReviewRating', 'googleReviewCount', 'googleReviewsUrl', 'toplineMessage', 'headerCtaText',
  'headerCtaUrl', 'footerDescription', 'footerExploreTitle', 'footerServicesTitle', 'footerContactTitle'
]);

export function validateContent(resource, input, partial = false) {
  const contract = contentContracts[resource];
  if (!contract) throw new AppError(404, 'Unknown content resource', null, 'NOT_FOUND');
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new AppError(422, 'Validation failed', [{ field: 'body', message: 'Expected a JSON object', code: 'invalid_type' }], 'VALIDATION_ERROR');
  }
  const issues = [];
  if (Object.keys(input).length === 0) issues.push({ field: 'body', message: 'At least one field is required' });
  for (const field of contract.required) {
    if (!partial && (input[field] === undefined || input[field] === null || input[field] === '')) {
      issues.push({ field, message: `${field} is required` });
    }
  }
  if (!partial && resource === 'banners' && !input.title && !input.label) issues.push({ field: 'title', message: 'title or label is required' });
  if (!partial && resource === 'gallery' && !input.title) issues.push({ field: 'title', message: 'title is required' });
  if (!partial && resource === 'gallery' && !input.imageUrl && !input.image && !(Array.isArray(input.images) && input.images.length)) issues.push({ field: 'imageUrl', message: 'imageUrl, image, or a non-empty images array is required' });
  if (!partial && resource === 'blogs' && ![input.body, input.content, input.intro].some((text) => typeof text === 'string' && text.trim()) &&
    !(Array.isArray(input.sections) && input.sections.length)) {
    issues.push({ field: 'body', message: 'body, content, intro, or sections is required' });
  }
  const allowedFields = new Set([
    'title', 'name', 'slug', 'status', 'description', 'summary', 'body', 'content', 'imageUrl', 'image', 'imageAlt',
    'categoryId', 'categoryIds', 'tagIds', 'featured', 'sortOrder', 'metaTitle', 'metaDescription', 'metaKeywords',
    'question', 'answer', 'quote', 'author', 'authorTitle', 'rating', 'key', 'value', 'serviceId', 'date',
    'startTime', 'endTime', 'capacity', 'url', 'mimeType', 'size', 'alt', 'caption', 'publishedAt', 'items',
    'price', 'duration', 'currency', 'phone', 'email', 'buttonText', 'buttonUrl', 'active', 'settings',
    'group', 'short', 'link', 'cta', 'label', 'excerpt', 'readTime', 'intro', 'sections', 'paragraphs',
    'folder', 'images', 'heading', 'detail', 'eyebrow', 'category', 'number', 'icon', 'videoId', 'serviceSlug', 'isPortrait',
    'location', 'pagePath', 'page', 'section', 'emphasis'
  ]);
  for (const [field, value] of Object.entries(input)) {
    if (!allowedFields.has(field)) issues.push({ field, message: 'Unknown field' });
    if (value !== null && !['string', 'number', 'boolean', 'object'].includes(typeof value)) {
      issues.push({ field, message: 'Invalid field type' });
    }
    if (field === 'slug' && value !== undefined && value !== null && (typeof value !== 'string' || value.length > 190)) {
      issues.push({ field, message: 'Slug must be a string of at most 190 characters' });
    }
    if (field === 'slug' && value && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) {
      issues.push({ field, message: 'Use lowercase letters, numbers, and hyphens' });
    }
    if (['title', 'name', 'question', 'key'].includes(field) && value !== undefined && (typeof value !== 'string' || value.trim().length === 0 || value.length > 250)) {
      issues.push({ field, message: `${field} must be a non-empty string of at most 250 characters` });
    }
    if (['description', 'summary', 'body', 'answer', 'quote', 'excerpt', 'intro'].includes(field) && value !== undefined &&
      (typeof value !== 'string' || !value.trim() || value.length > (field === 'description' ? 20000 : 200000))) {
      issues.push({ field, message: `${field} must be a non-empty string within the size limit` });
    }
    if (resource === 'banners' && ['title', 'label'].includes(field) && value !== undefined &&
      (typeof value !== 'string' || !value.trim() || value.length > 250)) {
      issues.push({ field, message: `${field} must be a non-empty string of at most 250 characters` });
    }
    if (field === 'slug' && value === null) issues.push({ field, message: 'Slug must be a string' });
    if (value !== undefined && fieldValidators[field] && !fieldValidators[field](value)) {
      issues.push({ field, message: `Invalid ${field}` });
    }
    if (resource === 'availability' && field === 'date' && !isIsoDate(value)) {
      issues.push({ field, message: 'Invalid date' });
    }
    if (typeof value === 'string' && value.length > 200000) issues.push({ field, message: 'Value is too long' });
    if ([    'title', 'name', 'question', 'answer', 'quote', 'subject', 'imageAlt', 'alt', 'author', 'authorTitle', 'buttonText', 'metaTitle', 'metaDescription', 'metaKeywords', 'caption', 'mimeType', 'startTime', 'endTime', 'phone', 'email', 'url', 'imageUrl', 'image', 'buttonUrl', 'group', 'short', 'link', 'cta', 'label', 'excerpt', 'readTime', 'intro', 'folder', 'heading', 'detail', 'eyebrow', 'category', 'date', 'icon', 'videoId', 'serviceSlug', 'number', 'location', 'pagePath', 'page', 'section', 'emphasis'].includes(field) &&
      value !== undefined && value !== null && typeof value !== 'string') {
      issues.push({ field, message: 'Expected a string' });
    }
    if (field === 'link' && value !== undefined && typeof value === 'string' && !(/^https?:\/\//i.test(value) || (value.startsWith('/') && !value.startsWith('//')))) {
      issues.push({ field, message: 'Link must be an HTTP(S) URL or root-relative path' });
    }
    if (['images', 'paragraphs'].includes(field) && value !== undefined &&
      (!Array.isArray(value) || value.length > 500 || value.some((item) => typeof item !== 'string' || !item.trim() || item.length > 2000 || (field === 'images' && item.includes('..'))))) {
      issues.push({ field, message: `${field} must be an array of safe strings` });
    }
    if (field === 'sections' && value !== undefined &&
      (!Array.isArray(value) || value.length > 100 || value.some((section) =>
        !section || typeof section !== 'object' || Array.isArray(section) ||
        !Object.keys(section).every((key) => ['heading', 'paragraphs'].includes(key)) ||
        (!section.heading && !section.paragraphs) ||
        (section.heading !== undefined && (typeof section.heading !== 'string' || section.heading.length > 250)) ||
        (section.paragraphs !== undefined && (!Array.isArray(section.paragraphs) || section.paragraphs.length > 100 || section.paragraphs.some((paragraph) => typeof paragraph !== 'string' || !paragraph.trim() || paragraph.length > 20000)))
      ))) {
      issues.push({ field, message: 'Sections must contain valid headings and paragraphs' });
    }
    if (['featured', 'active', 'isPortrait'].includes(field) && value !== undefined && typeof value !== 'boolean') {
      issues.push({ field, message: 'Expected a boolean' });
    }
    if (['sortOrder', 'rating', 'size', 'duration'].includes(field) &&
      value !== undefined && (typeof value !== 'number' || !Number.isFinite(value) || value < 0)) {
      issues.push({ field, message: 'Expected a non-negative number' });
    }
    if (field === 'rating' && typeof value === 'number' && value > 5) issues.push({ field, message: 'Rating cannot exceed 5' });
    if (field === 'icon' && value !== undefined && !['certificate', 'sparkles', 'house', 'heart'].includes(value)) {
      issues.push({ field, message: 'Choose a supported highlight icon' });
    }
    if (field === 'price' && value !== undefined && !((typeof value === 'number' && Number.isFinite(value) && value >= 0) || (typeof value === 'string' && value.length <= 120))) {
      issues.push({ field, message: 'Price must be a non-negative number or a short text value' });
    }
    if (['categoryIds', 'tagIds', 'items'].includes(field) && value !== undefined &&
      (!Array.isArray(value) || value.length > 500)) {
      issues.push({ field, message: 'Expected an array with at most 500 entries' });
    }
    if (['categoryId', 'serviceId'].includes(field) && value !== undefined && (!Number.isSafeInteger(Number(value)) || Number(value) <= 0)) {
      issues.push({ field, message: 'Expected a positive integer ID' });
    }
    if (field === 'publishedAt' && value !== undefined && (typeof value !== 'string' || Number.isNaN(Date.parse(value)))) {
      issues.push({ field, message: 'Expected a valid publication date' });
    }
  }
  if (input.status !== undefined && !['draft', 'published', 'archived', 'active', 'inactive'].includes(input.status)) {
    issues.push({ field: 'status', message: 'Invalid status' });
  }
  if (issues.length) throw new AppError(422, 'Validation failed', issues.map((issue) => ({ ...issue, code: 'invalid_value' })), 'VALIDATION_ERROR');
  if (resource === 'site-settings' && input.value !== undefined) {
    const invalidSetting = input.key === 'googleReviewRating'
      ? !Number.isFinite(Number(input.value)) || Number(input.value) < 0 || Number(input.value) > 5
      : input.key === 'googleReviewCount'
        ? !Number.isSafeInteger(Number(input.value)) || Number(input.value) < 0
        : input.key === 'googleReviewsUrl'
          ? typeof input.value !== 'string' || !/^https:\/\//i.test(input.value)
          : input.key === 'socialLinks'
            ? !Array.isArray(input.value) || input.value.some((link) =>
              !link || typeof link !== 'object' || typeof link.name !== 'string' ||
              typeof link.url !== 'string' || !/^https:\/\//i.test(link.url))
            : false;
    const invalidCtaUrl = input.key === 'headerCtaUrl' &&
      (typeof input.value !== 'string' || !input.value.startsWith('/') || input.value.startsWith('//'));
    if (invalidSetting || invalidCtaUrl) {
      throw new AppError(422, 'Validation failed', [{ field: 'value', message: 'Enter a valid value for this setting', code: 'invalid_value' }], 'VALIDATION_ERROR');
    }
  }
  if (resource === 'navigation-links' && input.location !== undefined &&
    !['header', 'footer-explore', 'footer-services'].includes(input.location)) {
    throw new AppError(422, 'Validation failed', [{ field: 'location', message: 'Choose a supported navigation area', code: 'invalid_value' }], 'VALIDATION_ERROR');
  }
  if (resource === 'page-sections' && input.page !== undefined &&
    !['home', 'about', 'how-it-works', 'services', 'gallery', 'faqs', 'contact', 'booking', 'blog'].includes(input.page)) {
    throw new AppError(422, 'Validation failed', [{ field: 'page', message: 'Choose a supported website page', code: 'invalid_value' }], 'VALIDATION_ERROR');
  }
  if (resource === 'page-sections' && input.section !== undefined &&
    !['hero', 'story', 'approach', 'values', 'value', 'cta', 'process'].includes(input.section)) {
    throw new AppError(422, 'Validation failed', [{ field: 'section', message: 'Choose a supported page section', code: 'invalid_value' }], 'VALIDATION_ERROR');
  }
  if (input.categoryIds !== undefined && (!Array.isArray(input.categoryIds) || input.categoryIds.some((id) => !Number.isSafeInteger(Number(id)) || Number(id) <= 0))) {
    throw new AppError(422, 'Validation failed', [{ field: 'categoryIds', message: 'Expected an array of positive integer IDs', code: 'invalid_value' }], 'VALIDATION_ERROR');
  }
  if (input.tagIds !== undefined && (!Array.isArray(input.tagIds) || input.tagIds.some((id) => !Number.isSafeInteger(Number(id)) || Number(id) <= 0))) {
    throw new AppError(422, 'Validation failed', [{ field: 'tagIds', message: 'Expected an array of positive integer IDs', code: 'invalid_value' }], 'VALIDATION_ERROR');
  }
  return input;
}

function recordData(record, isAdmin = false) {
  let data = record.data;
  if (!isAdmin && record.resource === 'site-settings' && !publicSettingKeys.has(data.key)) data = { key: null, value: null };
  return { id: record.id, resource: record.resource, title: record.title, slug: record.slug, status: record.status, ...data, createdAt: record.createdAt, updatedAt: record.updatedAt };
}

export function paginatePublicSettings(records, page, limit) {
  const visible = records.filter((record) => publicSettingKeys.has(record.data?.key));
  const offset = (page - 1) * limit;
  return { rows: visible.slice(offset, offset + limit), total: visible.length };
}

export async function listContent(resource, query, isAdmin = false) {
  const { page, limit, offset } = pagination(query);
  const where = { resource };
  if (!isAdmin) where.status = 'published';
  else if (query.status && ['draft', 'published', 'archived', 'active', 'inactive'].includes(query.status)) where.status = query.status;
  if (query.search) {
    const needle = String(query.search).slice(0, 100);
    where[Op.or] = [{ title: { [Op.like]: `%${needle}%` } }, { slug: { [Op.like]: `%${needle}%` } }];
  }
  let rows;
  let count;
  if (resource === 'site-settings' && !isAdmin) {
    const records = await ContentRecord.findAll({ where, order: [['createdAt', 'DESC']] });
    ({ rows, total: count } = paginatePublicSettings(records, page, limit));
  } else if ([
    'banners', 'services', 'gallery', 'blogs', 'faqs', 'process-steps', 'frame-styles',
    'videos', 'home-videos', 'trust-items', 'baby-collections', 'service-gallery', 'navigation-links', 'page-seo', 'page-sections'
  ].includes(resource)) {
    const records = await ContentRecord.findAll({ where, order: [['id', 'ASC']] });
    records.sort((left, right) => {
      const orderDifference = Number(left.data.sortOrder || 0) - Number(right.data.sortOrder || 0);
      return orderDifference || Number(left.id) - Number(right.id);
    });
    count = records.length;
    rows = records.slice(offset, offset + limit);
  } else {
    ({ rows, count } = await ContentRecord.findAndCountAll({ where, limit, offset, order: [['createdAt', 'DESC']] }));
  }
  return { data: rows.map((record) => recordData(record, isAdmin)), pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) } };
}

export async function getContent(resource, key, isAdmin = false) {
  const where = { resource, [Number.isSafeInteger(Number(key)) ? 'id' : 'slug']: key };
  if (!isAdmin) where.status = 'published';
  const record = await ContentRecord.findOne({ where });
  if (!record) throw new AppError(404, 'Content not found', null, 'NOT_FOUND');
  if (!isAdmin && resource === 'site-settings' && !publicSettingKeys.has(record.data.key)) {
    throw new AppError(404, 'Content not found', null, 'NOT_FOUND');
  }
  return recordData(record, isAdmin);
}

export async function createContent(resource, input, userId) {
  validateContent(resource, input);
  if (resource === 'site-settings') {
    const records = await ContentRecord.findAll({ where: { resource } });
    if (records.some((record) => record.data.key === input.key)) {
      throw new AppError(409, 'A setting with this name already exists', null, 'CONFLICT');
    }
  }
  const contract = contentContracts[resource];
  const title = String(input[contract.title] || input.label).trim();
  const slug = input.slug ? String(input.slug).trim().toLowerCase() : null;
  const { status = resource === 'availability' ? 'active' : 'draft', ...fields } = input;
  const record = await ContentRecord.create({ resource, slug, title, status, data: fields, createdBy: userId, updatedBy: userId });
  return recordData(record, true);
}

export async function updateContent(resource, id, input, userId) {
  validateContent(resource, input, true);
  const record = await ContentRecord.findOne({ where: { id, resource } });
  if (!record) throw new AppError(404, 'Content not found', null, 'NOT_FOUND');
  if (resource === 'site-settings' && input.key !== undefined && input.key !== record.data.key) {
    const records = await ContentRecord.findAll({ where: { resource } });
    if (records.some((candidate) => candidate.id !== record.id && candidate.data.key === input.key)) {
      throw new AppError(409, 'A setting with this name already exists', null, 'CONFLICT');
    }
  }
  const contract = contentContracts[resource];
  const attrs = { ...record.data, ...input };
  const newTitle = input[contract.title] ?? (resource === 'banners' ? input.label : undefined);
  const title = newTitle === undefined ? record.title : String(newTitle).trim();
  const slug = input.slug === undefined ? record.slug : String(input.slug).trim().toLowerCase();
  const status = input.status || record.status;
  attrs[contract.title] = title;
  delete attrs.slug; delete attrs.status;
  await record.update({ title, slug, status, data: attrs, updatedBy: userId });
  return recordData(record, true);
}

export async function deleteContent(resource, id) {
  const record = await ContentRecord.findOne({ where: { id, resource } });
  if (!record) throw new AppError(404, 'Content not found', null, 'NOT_FOUND');
  await record.destroy();
}
