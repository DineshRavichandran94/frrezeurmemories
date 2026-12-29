const paths = {
  '/health/live': {
    get: { summary: 'Liveness probe', responses: { 200: { description: 'Process is running' } } }
  },
  '/api/v1/auth/login': {
    post: {
      summary: 'Sign in',
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['email', 'password'],
              properties: { email: { type: 'string', format: 'email' }, password: { type: 'string' } }
            }
          }
        }
      },
      responses: { 200: { description: 'JWT access and refresh tokens' }, 401: { description: 'Invalid credentials' } }
    }
  },
  '/api/v1/auth/refresh': {
    post: { summary: 'Rotate a refresh token', responses: { 200: { description: 'Rotated tokens' }, 401: { description: 'Invalid token' } } }
  },
  '/api/v1/auth/logout': {
    post: { summary: 'Revoke a refresh token', responses: { 200: { description: 'Signed out' } } }
  },
  '/api/v1/auth/change-password': {
    post: {
      summary: 'Change the current user password and revoke refresh tokens',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['currentPassword', 'newPassword'],
              properties: { currentPassword: { type: 'string' }, newPassword: { type: 'string', minLength: 12, maxLength: 128 } }
            }
          }
        }
      },
      responses: { 200: { description: 'Password changed; sign in again' }, 401: { description: 'Authentication failed' }, 422: { description: 'Invalid current or new password' } }
    }
  },
  '/api/v1/bookings': {
    post: {
      summary: 'Reserve an available service slot',
      parameters: [{ in: 'header', name: 'Idempotency-Key', schema: { type: 'string' } }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['serviceId', 'name', 'email', 'phone', 'date', 'startTime'],
              properties: {
                serviceId: { type: 'integer' }, name: { type: 'string' }, email: { type: 'string', format: 'email' },
                phone: { type: 'string' }, date: { type: 'string', format: 'date' },
                startTime: { type: 'string', example: '10:30' }, notes: { type: 'string' }
              }
            }
          }
        }
      },
      responses: {
        201: { description: 'Booking created with pending status' },
        409: { description: 'Slot is full or duplicate booking' },
        422: { description: 'Validation error' }
      }
    }
  },
  '/api/v1/enquiries': {
    post: { summary: 'Submit an enquiry', responses: { 201: { description: 'Enquiry accepted' }, 422: { description: 'Validation error' } } }
  },
  '/api/v1/availability': {
    get: {
      summary: 'List available time slots',
      parameters: [
        { in: 'query', name: 'serviceId', schema: { type: 'integer' } },
        { in: 'query', name: 'date', schema: { type: 'string', format: 'date' } }
      ],
      responses: { 200: { description: 'Available slots' } }
    }
  },
  '/api/v1/admin/bookings': {
    get: { summary: 'List bookings', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Paginated bookings' }, 403: { description: 'Permission denied' } } }
  },
  '/api/v1/admin/bookings/{id}/status': {
    patch: {
      summary: 'Change booking status',
      security: [{ bearerAuth: [] }],
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
      responses: { 200: { description: 'Status changed and history recorded' }, 409: { description: 'Invalid transition' } }
    }
  },
  '/api/v1/admin/bookings/{id}/payments': {
    post: {
      summary: 'Record a booking payment',
      security: [{ bearerAuth: [] }],
      parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }],
      responses: { 201: { description: 'Payment recorded' } }
    }
  }
};

const contentResources = [
  'categories', 'services', 'gallery', 'blogs', 'blog-categories', 'tags',
  'banners', 'testimonials', 'faqs', 'pages', 'site-settings', 'process-steps', 'frame-styles',
  'videos', 'home-videos', 'trust-items', 'baby-collections', 'service-gallery', 'navigation-links',
  'page-seo', 'page-sections'
];
for (const resource of contentResources) {
  paths[`/api/v1/${resource}`] = {
    get: { summary: `List published ${resource}`, responses: { 200: { description: 'Paginated records' } } }
  };
  paths[`/api/v1/admin/${resource}`] = {
    get: { summary: `List ${resource}`, security: [{ bearerAuth: [] }], responses: { 200: { description: 'Records' } } },
    post: { summary: `Create ${resource}`, security: [{ bearerAuth: [] }], responses: { 201: { description: 'Record created' }, 422: { description: 'Validation error' } } }
  };
}

export const swaggerDocument = {
  openapi: '3.0.3',
  info: { title: 'Casting Business API', version: '1.0.0', description: 'Versioned REST API for the casting studio website and admin console.' },
  servers: [{ url: '/' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Envelope: {
        type: 'object',
        required: ['success', 'message', 'data', 'errors'],
        properties: { success: { type: 'boolean' }, message: { type: 'string' }, data: {}, errors: { nullable: true } }
      },
      Error: {
        type: 'object',
        required: ['success', 'message', 'data', 'errors'],
        properties: { success: { type: 'boolean', example: false }, message: { type: 'string' }, data: { nullable: true }, errors: { nullable: true } }
      }
    }
  },
  paths
};
