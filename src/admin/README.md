# Admin application

The admin client is part of the root Vite application. Run `npm run dev` from the project root and open `/admin`; run `npm run build` there to build the public site and admin panel together. For database and API setup, see [../../backend/README.md](../../backend/README.md).

## API contract assumptions

- The base URL already includes `/api/v1`; authentication requests use `/auth/...` and protected resource requests use `/admin/...`.
- Requests and responses use JSON. Successful responses follow `{ success, message, data, errors, pagination? }`. The client unwraps `data` only when `success` is true and surfaces server `message`/`errors` for failures. A non-success envelope is never treated as empty/successful data.
- Login is `POST /auth/login` with `{ email, password }`, returning `data.accessToken`, `data.refreshToken`, and `data.user`. Expired access tokens are refreshed through `POST /auth/refresh` with `{ refreshToken }`; refresh tokens rotate and both new tokens are stored. Logout is `POST /auth/logout` with `{ refreshToken }`. Protected requests send `Authorization: Bearer <accessToken>`.
- Users can change their own password using `POST /auth/change-password` with `{ currentPassword, newPassword }`. A successful change revokes refresh tokens and signs the user out.
- Access and refresh tokens are held in `sessionStorage` (tab-scoped and cleared on logout or refresh failure). Serve the UI and API over HTTPS outside local development; no credentials are stored persistently.
- Dashboard totals are `bookings`, `enquiries`, and `publishedContent`. Latest bookings and enquiries are loaded from their respective paginated admin endpoints.
- Protected content endpoints use `/admin/{categories,services,gallery,blogs,banners,testimonials,faqs,pages,site-settings}`. The Settings navigation item maps to `/admin/site-settings`. These lists accept `page`, `limit`, `search`, and supported `status` filters; create uses `POST`, edits use `PATCH`, and delete uses `DELETE`. Users and enquiries have their own `GET`/`POST`/`PATCH`/`DELETE` routes. Lists use `data` arrays with pagination metadata.
- Bookings support list/detail, status changes via `PATCH /admin/bookings/:id/status`, and payments via `POST /admin/bookings/:id/payments`; there is no generic booking create/edit/delete route. The UI exposes only those supported operations.
- Media is uploaded as multipart field `file` (optional `title`/`alt`) to `POST /admin/media/upload`.
- Image fields include a direct **Upload image** button. The selected JPEG, PNG, WebP, or GIF is uploaded through `/admin/media/upload`, and its returned URL is placed into the field automatically.
- Lead Management includes All Leads, Add New Lead, Bulk Lead Upload, Telecalling, Follow-up & Reminders, and Converted Leads. Lead records use `/admin/leads`; call history and follow-ups use `/admin/leads/:id/calls` and `/admin/leads/:id/followups`.
- Order Management includes All Orders, Impression Appointments, Production Tracking, Upcoming Deliveries, and Completed Orders. Order details use `/admin/orders/:id`, stage updates use `/admin/orders/:id/stages/:stageKey`, and items, payments, deliveries, and attachments use their dedicated order routes.
- Reports & Analytics generates live lead, telecaller, follow-up, conversion, order, impression, production, material, delivery, payment, and employee reports with Excel/CSV download.
- Content create/edit sends JSON using each resource's fields and server validation. User forms use the dedicated user and role endpoints. User, enquiry, and booking lists support text search and status filters; unsupported or unavailable endpoints are shown as errors, not replaced with sample data.

The admin client shares the root application's frontend dependencies and uses the same MySQL-backed API as the public website.

In local Vite development it connects to `http://localhost:4000/api/v1` by default. Production builds use the same-origin `/api/v1`; when hosting the admin separately from the API, set `VITE_API_URL` to the API's full `/api/v1` URL before building.
