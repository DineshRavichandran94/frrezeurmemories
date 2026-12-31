# Casting Business API

Node.js ESM/Express API and production web server for the casting studio website and admin console. Local development uses the Vite server; the Docker image builds and serves both web applications from the API origin.

## Requirements and setup

- Node.js 20+
- MySQL 8.0+ (InnoDB), or the MariaDB server bundled with XAMPP, with the `freeze` database available

The API loads `.env.development` for local development and `.env.production` for production. The development file contains local defaults; replace the production placeholders with private database credentials and strong, separate JWT secrets before deployment. Environment files are ignored by Git.

### Local XAMPP setup

1. Start **MySQL** in the XAMPP Control Panel. Open phpMyAdmin and run this SQL to create the application database and a dedicated local account (replace the example password with your own):

   ```sql
   CREATE DATABASE IF NOT EXISTS freeze CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER IF NOT EXISTS 'casting_api'@'localhost' IDENTIFIED BY 'choose-a-strong-local-password';
   GRANT ALL PRIVILEGES ON freeze.* TO 'casting_api'@'localhost';
   ```

   If that account already exists, use `ALTER USER 'casting_api'@'localhost' IDENTIFIED BY 'your-password';` and use the same password in the API environment file.
2. In `backend/.env.development`, set `DB_HOST=localhost`, `DB_PORT=3306`, `DB_NAME=freeze`, `DB_USER=casting_api`, and `DB_PASSWORD` to the password you chose. Do not use the XAMPP root account for the application.
3. Run the migration and seed commands below. Migrations create the tables and indexes inside `freeze`; the database itself must exist first.

```powershell
cd backend
# Edit .env.development with the XAMPP database credentials above and two different random JWT secrets (32+ characters).
npm ci
npm run migrate
npm run seed:website
npm run seed
npm start
```

In a second terminal from the project root, run `npm run dev`. The public site is at `http://localhost:5173/`; the admin panel is at `http://localhost:5173/admin`. Once the root production build exists, running the API with `WEB_DIST_DIR=../dist` also serves both applications.

`npm run seed:website` imports the existing website's real content, including page sections, process steps, frame styles, video collections, trust highlights, gallery collections, navigation, SEO, and public contact settings. It only adds missing records, so reruns do not overwrite content edited in the admin panel. `npm run seed` creates the Super Admin, Admin, and Staff roles, their permission grants, and the permission catalog. Set both `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` before the initial run to create the first Super Admin; seeding fails if no Super Admin exists and no bootstrap credentials are provided. Passwords are bcrypt-hashed; a later seed never changes an existing account's password. `BOOTSTRAP_ADMIN_PASSWORD` must be 12–72 UTF-8 bytes.

The API intentionally does not run schema changes automatically at server startup. Apply migrations as a deployment step before starting new application instances. Set `API_BASE_URL` to the public HTTPS API URL and `FRONTEND_ORIGIN` to a comma-separated list of exact allowed origins (the example allows Vite on port 5173). Production also rejects the example database credentials and local URL defaults. Do not use `*` with credentials or put secrets in source control. Replace both example JWT secrets with separate cryptographically random values.

## Docker Compose

Copy `.env.example` to `.env`, set secrets, and set `DB_HOST=mysql`. Set `MYSQL_ROOT_PASSWORD` as an additional environment variable before running:

```powershell
docker compose up --build -d
```

The container builds the website and admin panel into the same image as the API. It waits for MySQL health, then runs migrations and idempotent seed commands before serving the public site at `/`, the admin panel at `/admin`, and API routes under `/api/v1`. Persistent MySQL and local-upload volumes are configured in Compose. Back up both volumes. For production, use managed MySQL and private S3-compatible storage as appropriate.

## API

Base path: `/api/v1`. Interactive docs: `/api/docs`; OpenAPI JSON: `/api/openapi.json`. Liveness and database readiness probes are `/health/live` and `/health/ready`.

All API responses use:

```json
{ "success": true, "message": "Services retrieved", "data": [], "errors": null, "pagination": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 } }
```

Validation failures use HTTP 422 and field-level `errors`; conflicts (including full/duplicate booking slots) use 409. Public content only returns `published` records. Admin list endpoints use `page` and `limit` (maximum 100), and support `search` or resource-specific filters where applicable.

### Public endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/services`, `/categories`, `/gallery`, `/blogs`, `/blog-categories`, `/tags`, `/banners`, `/testimonials`, `/faqs`, `/pages`, `/site-settings`, `/process-steps`, `/frame-styles`, `/videos`, `/home-videos`, `/trust-items`, `/baby-collections`, `/service-gallery`, `/navigation-links`, `/page-seo`, `/page-sections` | Published content collection |
| GET | `/{resource}/{slug-or-id}` | Published content item |
| GET | `/availability?serviceId=&date=` | Remaining public booking slots |
| GET | `/services/{serviceId}/availability` | Slots for one published service |
| POST | `/bookings` | Transactionally reserve a slot; optional `Idempotency-Key` |
| POST | `/enquiries` | Submit an enquiry |
| GET | `/media/{uuid.ext}` | Redirect to local media or a short-lived S3 signed URL |

### Authentication and admin endpoints

- `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/change-password`, `GET /auth/me`
- `GET /admin/dashboard`
- `/admin/{resource}` supports GET, POST, PATCH `/{id}`, and DELETE `/{id}` for `gallery`, `blogs`, `banners`, and `testimonials`. Admin content supports `draft`, `published`, and `archived`.
- `/admin/media/upload` uploads an image and returns its URL. Multipart field name is `file`.
- `/admin/bookings`, `/admin/bookings/{id}`, `/admin/bookings/{id}/status`, `/admin/bookings/{id}/payments`, and `/admin/payments`
- `/admin/enquiries` supports list, create, read, update status/assignment, and delete.
- `/admin/leads`, `/admin/leads/{id}`, `/admin/leads/{id}/calls`, `/admin/leads/{id}/followups`, and `/admin/leads/{id}/convert` manage lead records and conversion.
- `/admin/leads/import-preview`, `/admin/leads/import`, `/admin/leads/template`, and `/admin/leads/export` support bulk CSV/XLS/XLSX lead import and export.
- `/admin/followups` stores and updates reminders; `/admin/staff` returns assignable users.
- `/admin/orders`, `/admin/orders/{id}`, `/admin/orders/{id}/stages/{stageKey}`, `/admin/orders/{id}/items`, `/admin/orders/{id}/payments`, `/admin/orders/{id}/deliveries`, and `/admin/orders/{id}/attachments` manage order tracking.
- `/admin/dashboard-stats` returns lead and order totals; `/admin/reports` and `/admin/reports/export` generate live Excel/CSV reports.
- Authentication and password management remain available through `/api/v1/auth`.

Admin routes require a bearer access token and the corresponding permission. Staff permissions are intentionally limited to bookings, enquiries, and dashboard. Access JWTs are short-lived; refresh tokens are stored as SHA-256 hashes, rotated transactionally, and revoked on logout, password change, or account deactivation. Password changes require the current password and revoke all refresh tokens.

### Content requests

Content records share a validated JSON envelope to avoid separate duplicate CRUD code. Fields are flattened in the API and stored as JSON alongside indexed `resource`, `slug`, `title`, and `status` columns. Each resource has required fields (for example, services require `name` and `description`, FAQs require `question` and `answer`, pages require `title` and `body`, and blogs require `title` plus body/content/intro/sections); unsupported fields are rejected. Common fields include `slug`, `status`, `imageUrl`, `categoryId`, `tagIds`, `featured`, `sortOrder`, `metaTitle`, and `metaDescription`.

The content contract also accepts the website's existing data shapes: services may use `group`, `short`, `image`, `alt`, and `content`; gallery entries accept `title`, `category`, `image` (or `imageUrl`), and collections may use a non-empty `images` array; blog posts accept `excerpt`, `category`, their display `date`/`readTime`, `image`, `intro`, and structured `sections` instead of a single body; banner slides accept `label`, `image`, `alt`, `link`, and `cta`. A banner's `label` is normalized into the indexed `title` while its source fields remain available. Image/link fields reject executable schemes and only accept HTTP(S) or root-relative paths (button links additionally accept `mailto:` and `tel:`); unknown top-level fields and malformed section/image arrays are rejected.

Example:

```json
{
  "name": "Baby Hand & Feet Casting",
  "description": "A handcrafted keepsake appointment.",
  "slug": "baby-casting",
  "status": "published",
  "price": "Contact studio"
}
```

## Booking and payment behavior

Booking writes lock a unique service/date/time slot row inside a MySQL transaction, reserve capacity only when available, reject an active duplicate for the same email and slot, and persist booking status history plus an admin notification in that transaction. Idempotency keys are unique and may be replayed only for the same booking details. Status transitions are explicitly constrained; cancelling or rejecting releases one reserved unit exactly once. Payment recording persists amount, currency, method, reference, status, timestamp, and recording user. This API records payments but does not process card transactions.

## Upload storage

Uploads are size-limited (`MAX_UPLOAD_MB`) and restricted to JPEG/PNG/WebP/GIF/MP4/WebM/PDF with content-signature checks. Filenames are generated by the server. `STORAGE_DRIVER=local` stores media below `UPLOAD_DIR`; `STORAGE_DRIVER=s3` uses private S3-compatible storage and serves short-lived signed download redirects. Configure `S3_BUCKET`, `S3_REGION`, optional `S3_ENDPOINT`, and credentials (or the AWS credential provider). Do not expose the upload directory as a writable web root.

## Tests

```powershell
npm test
```

The automated tests cover validation and file-signature behavior. No MySQL service is bundled in the project; database migrations, concurrent reservations, seed execution, and database-backed routes must be verified against a provisioned MySQL instance before deployment.
#   f r e e z e _ b a c k e n d  
 