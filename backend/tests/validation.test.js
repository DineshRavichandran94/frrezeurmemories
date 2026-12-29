import test from 'node:test';
import assert from 'node:assert/strict';
import { Op } from 'sequelize';

process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-at-least-32-characters-long';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-at-least-32-characters-long';
process.env.FRONTEND_ORIGIN = 'http://localhost:5173,http://localhost:5174';

const [{ listBookings, listEnquiries, validateBooking }, { contentContracts, paginatePublicSettings, validateContent }, { validateUpload }] = await Promise.all([
  import('../src/services/bookings.js'),
  import('../src/services/content.js'),
  import('../src/services/storage.js')
]);
const { Booking, Enquiry } = await import('../src/models/index.js');
const { AppError } = await import('../src/utils/http.js');

test('booking validation normalizes contact data and keeps the appointment fields', () => {
  const booking = validateBooking({
    serviceId: '12',
    name: '  Casey Example ',
    email: 'CASEY@example.com',
    phone: '+91 98765 43210',
    date: '2030-05-23',
    startTime: '10:30',
    notes: '  Call on arrival '
  });
  assert.equal(booking.serviceId, 12);
  assert.equal(booking.customerName, 'Casey Example');
  assert.equal(booking.customerEmail, 'casey@example.com');
  assert.equal(booking.notes, 'Call on arrival');
});

test('booking validation rejects invalid dates, contact details, and extra fields', () => {
  assert.throws(() => validateBooking({
    serviceId: 3, name: 'A', email: 'not-an-email', phone: 'abc',
    date: '2030-02-31', startTime: '25:00', unrelated: 'rejected'
  }), (error) => error instanceof AppError && error.status === 422 && error.errors.length >= 5);
});

test('admin booking and enquiry searches build bounded field filters', async () => {
  const originalBookingFind = Booking.findAndCountAll;
  const originalEnquiryFind = Enquiry.findAndCountAll;
  let bookingOptions;
  let enquiryOptions;
  Booking.findAndCountAll = async (options) => { bookingOptions = options; return { rows: [], count: 0 }; };
  Enquiry.findAndCountAll = async (options) => { enquiryOptions = options; return { rows: [], count: 0 }; };
  try {
    await listBookings({ search: '  Casey  ' });
    await listEnquiries({ search: '  Casey  ' });
    assert.deepEqual(bookingOptions.where[Op.or].map((condition) => Object.keys(condition)[0]), [
      'reference', 'customerName', 'customerEmail', 'customerPhone'
    ]);
    assert.equal(bookingOptions.where[Op.or][0].reference[Op.like], '%Casey%');
    assert.deepEqual(enquiryOptions.where[Op.or].map((condition) => Object.keys(condition)[0]), [
      'name', 'email', 'phone', 'subject', 'message'
    ]);
    assert.equal(enquiryOptions.where[Op.or][0].name[Op.like], '%Casey%');
  } finally {
    Booking.findAndCountAll = originalBookingFind;
    Enquiry.findAndCountAll = originalEnquiryFind;
  }
});

test('content contracts require resource-specific fields and reject unknown input', () => {
  assert.ok(contentContracts.services);
  assert.equal(validateContent('services', { name: 'Baby Casting', description: 'A studio appointment', slug: 'baby-casting' }).name, 'Baby Casting');
  assert.throws(() => validateContent('faqs', { question: 'When?', unknown: true }), (error) =>
    error instanceof AppError && error.status === 422 && error.errors.some((issue) => issue.field === 'answer') &&
    error.errors.some((issue) => issue.field === 'unknown'));
});

test('public settings are filtered before page slicing and pagination counts only visible keys', () => {
  const rows = [
    { id: 1, data: { key: 'privateToken', value: 'hidden' } },
    { id: 2, data: { key: 'siteName', value: 'Studio' } },
    { id: 3, data: { key: 'privateSecret', value: 'hidden' } },
    { id: 4, data: { key: 'contactEmail', value: 'hello@example.com' } },
    { id: 5, data: { key: 'seoTitle', value: 'Studio' } }
  ];
  const firstPage = paginatePublicSettings(rows, 1, 2);
  const secondPage = paginatePublicSettings(rows, 2, 2);
  assert.deepEqual(firstPage.rows.map((record) => record.id), [2, 4]);
  assert.deepEqual(secondPage.rows.map((record) => record.id), [5]);
  assert.equal(firstPage.total, 3);
  assert.equal(secondPage.total, 3);
});

test('content validation rejects malformed SEO and status fields', () => {
  assert.throws(() => validateContent('pages', {
    title: 'Home', body: 'Welcome', slug: '../home', status: 'live'
  }), (error) => error instanceof AppError && error.status === 422 && error.errors.length >= 2);
});

test('service content accepts website-ready price labels and rejects unsafe image URLs', () => {
  assert.doesNotThrow(() => validateContent('services', {
    name: 'Baby Casting', description: 'Details', price: 'Contact studio', imageUrl: '/images/service.png'
  }));
  assert.throws(() => validateContent('gallery', { title: 'Photo', imageUrl: 'javascript:alert(1)' }),
    (error) => error instanceof AppError && error.status === 422);
});

test('content accepts the existing website service, gallery, blog, and slide shapes', () => {
  assert.doesNotThrow(() => validateContent('services', {
    name: 'Baby Casting', group: 'Baby & Kids', short: 'A keepsake', description: 'Details',
    image: '/images/service.jpg', alt: 'A frame', content: { heading: 'Plan a session', paragraphs: ['First'] }
  }));
  assert.doesNotThrow(() => validateContent('gallery', {
    title: 'Baby casting', category: 'Baby', image: '/images/photo.jpg', alt: 'A keepsake'
  }));
  assert.doesNotThrow(() => validateContent('blogs', {
    title: 'Casting guide', slug: 'casting-guide', excerpt: 'An introduction',
    date: '12 December 2026', readTime: '5 min read', image: '/images/photo.jpg',
    intro: 'Opening paragraph', sections: [{ heading: 'Choose a time', paragraphs: ['Details'] }]
  }));
  assert.doesNotThrow(() => validateContent('banners', {
    label: '3D Casting', image: '/images/hero.jpg', link: '/services/baby-casting',
    cta: 'Explore casting', alt: 'Studio banner'
  }));
  assert.doesNotThrow(() => validateContent('gallery', { title: 'Renamed photo' }, true));
  assert.doesNotThrow(() => validateContent('blogs', { title: 'Renamed article' }, true));
});

test('website section content validates IDs and required fields for editable static sections', () => {
  assert.doesNotThrow(() => validateContent('process-steps', {
    title: 'Plan your casting', summary: 'Tell the studio what matters.', number: '01'
  }));
  assert.doesNotThrow(() => validateContent('home-videos', {
    title: 'Studio video', videoId: 'CRotfbOX-qw', isPortrait: false
  }));
  assert.doesNotThrow(() => validateContent('baby-collections', {
    title: 'Classic frames', folder: 'Classic frames', images: ['one.jpg', 'two.jpg']
  }));
  assert.doesNotThrow(() => validateContent('navigation-links', {
    title: 'Home', url: '/', location: 'header'
  }));
  assert.doesNotThrow(() => validateContent('page-seo', {
    pagePath: '/about', title: 'About', description: 'About the studio'
  }));
  assert.doesNotThrow(() => validateContent('page-sections', {
    title: 'About introduction', page: 'about', section: 'hero',
    heading: 'About the studio', paragraphs: ['Since 2018.']
  }));
  assert.throws(() => validateContent('videos', {
    title: 'Studio video', videoId: 'not-a-youtube-id'
  }), (error) => error instanceof AppError && error.status === 422);
  assert.throws(() => validateContent('page-seo', {
    pagePath: '//example.com', title: 'About', description: 'About the studio'
  }), (error) => error instanceof AppError && error.status === 422);
  assert.throws(() => validateContent('page-sections', {
    title: 'Bad page section', page: '../admin', section: 'hero'
  }), (error) => error instanceof AppError && error.status === 422);
});

test('upload validation requires declared MIME type and matching file signatures', () => {
  assert.throws(() => validateUpload({ mimetype: 'text/html', buffer: Buffer.from('<script>') }),
    (error) => error instanceof AppError && error.status === 415);
  assert.throws(() => validateUpload({ mimetype: 'image/png', buffer: Buffer.from('not an image') }),
    (error) => error instanceof AppError && error.code === 'INVALID_FILE_CONTENT');
  assert.doesNotThrow(() => validateUpload({
    mimetype: 'image/png',
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  }));
});

test('HTTP liveness response follows the standard API envelope', async () => {
  const { default: app } = await import('../src/app.js');
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise((resolve) => server.once('listening', resolve));
    const response = await fetch(`http://127.0.0.1:${server.address().port}/health/live`);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(Object.keys(body).slice(0, 4), ['success', 'message', 'data', 'errors']);
    assert.equal(body.success, true);
    const adminOrigin = await fetch(`http://127.0.0.1:${server.address().port}/health/live`, {
      headers: { origin: 'http://localhost:5174' }
    });
    assert.equal(adminOrigin.headers.get('access-control-allow-origin'), 'http://localhost:5174');

    const invalidBooking = await fetch(`http://127.0.0.1:${server.address().port}/api/v1/bookings`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ serviceId: 'bad', name: 'A', email: 'bad', phone: 'x', date: '2030-02-31', startTime: '25:00' })
    });
    const invalidBody = await invalidBooking.json();
    assert.equal(invalidBooking.status, 422);
    assert.equal(invalidBody.success, false);
    assert.equal(invalidBody.data, null);
    assert.ok(Array.isArray(invalidBody.errors));

    const docs = await fetch(`http://127.0.0.1:${server.address().port}/api/openapi.json`);
    const docsBody = await docs.json();
    assert.equal(docsBody.openapi, '3.0.3');
    assert.ok(docsBody.paths['/api/v1/bookings']);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
