# Properties Listing System — Design

Date: 2026-11-29  
Status: Proposed — awaiting approval

## Intent

Replace the static “Properties — Coming next” admin card and the hard-coded public plot portfolio with a complete, D1-backed property listing system. Admins should be able to curate real Karachi plot inventory, upload images directly to Cloudinary from the admin panel, and publish listings that immediately appear on the public site. Visitors should be able to use the Hero Society Quick Finder or a society detail modal to filter the live portfolio and land on the matching properties smoothly.

## Goals

- Create a `PROPERTIES` table in D1 with typed columns for society, price, status, verification, featuring, JSON features, Cloudinary image references, and timestamps.
- Seed realistic Karachi plot listings only when the table is empty, using the active societies already present in `SOCIETIES`.
- Provide public `GET /api/properties` with parameterized society, type, price/demand, status, and search filters, ordered by `is_featured DESC, id DESC`.
- Provide guarded admin CRUD endpoints plus a guarded Cloudinary upload endpoint. No R2 bindings or buckets anywhere.
- Replace the admin placeholder with a full Properties Management panel that can add, edit, delete, and upload images.
- Render live properties on the public site with lazy Cloudinary images and WhatsApp/Request Details actions.
- Make both the Hero Quick Finder and Society Details modal set filters and smooth-scroll to `#listings`.

## Non-goals

- No inquiries management implementation; the Inquiries card stays a placeholder.
- No buyer accounts, saved searches, or checkout/payment flow.
- No client-side direct Cloudinary uploads; all uploads go through the Worker.
- No Cloudflare R2 usage, bindings, or configuration.
- No new image-processing pipeline beyond Cloudinary’s standard image upload response.

## Constraints and current-state findings

- Existing migrations are `0001`–`0005`. There is no `PROPERTIES` migration. The local D1 state has no `PROPERTIES` table; the remote D1 database has an incompatible legacy `PROPERTIES` table with **0 rows** (old columns such as `slug`, `category`, `size_value`, `image_urls`).
- `src/worker.ts` has a legacy raw `GET /api/properties` stub via `API_TABLES` (`/api/properties`: `PROPERTIES`) at lines 105–110 and 1392–1406. It must be removed/replaced before a typed route is added, otherwise the generic stub wins.
- `requireAdmin()` at `src/worker.ts:412–421` already enforces `role === 'admin' && is_active === 1` and returns `403 { error: "Admin access required." }`. Every new admin route and the upload endpoint must go through `handleAdmin()`.
- `wrangler.jsonc` binds D1 as `DB` and has no Cloudinary or R2 config. `.dev.vars*` is ignored, so local secrets belong there.
- `App.tsx` already owns `demand`, `societyFilter`, and a smooth-scroll helper used by `SocietyDetailsModal`. The Hero Quick Finder currently builds a WhatsApp link instead of filtering the page.
- `FeaturedPlots`, `PlotCard`, and `PlotDetailsModal` currently consume the static `Listing` type from `src/data/siteContent.ts`. They will be converted to the new shared `Property` type; `LISTINGS` remains only as a fallback source.
- The project has no test runner or test script. Verification will use one-off esbuild/render/source scripts plus `typecheck`, `build`, `lint`, and local D1/Worker checks.

## Approaches considered

1. **D1-first with a typed shared `Property` model — chosen.** Create one canonical `Property` type and client API module, move public cards to live data, and keep static `LISTINGS` only as an offline fallback. This gives one filtering path and one card implementation.
2. **Hybrid static + live.** Keep existing static cards and append D1 results. Rejected: duplicate UI and two filtering models, with no benefit since the API is the source of truth.
3. **Client-only unsigned Cloudinary upload.** Rejected: it bypasses the required guarded Worker endpoint and cannot enforce admin-only access or size/type validation centrally.

## Design

### 1. Migration: `migrations/0006_create_properties.sql`

Create the target `PROPERTIES` table with exactly these columns:

`id`, `title`, `society_id`, `society_name`, `corridor`, `property_type`, `plot_size`, `price_display`, `price_pkr`, `demand_unit`, `status`, `is_verified`, `is_featured`, `location_details`, `description`, `features`, `image_url`, `cloudinary_public_id`, `gallery_urls`, `created_at`, `updated_at`.

Because the remote legacy table is incompatible and confirmed empty, rebuild cleanly using the `0005` pattern: create `PROPERTIES_NEW` with the exact target schema, drop the old `PROPERTIES`, rename `PROPERTIES_NEW` to `PROPERTIES`, then create indexes. This avoids depending on legacy-only columns such as `slug` or `size_value`. No legacy rows are preserved because both local and remote tables are empty.

Use SQLite `datetime('now')` defaults where appropriate, and CHECK constraints for `demand_unit IN ('Lac','Cr')` and `status IN ('Available','Reserved','Sold')`. `society_id` references `SOCIETIES(id) ON DELETE SET NULL`. `features` and `gallery_urls` default to `'[]'`. Add indexes on `(is_featured, id)`, `(society_id)`, `(property_type)`, and `(status)`.

Seed only when `PROPERTIES` has zero rows. Use active societies from `SOCIETIES` so both the local launch set and the existing remote society names work. Seed 8–10 listings with varied types, sizes, prices, statuses, verified/featured flags, realistic descriptions, features, and the existing static image URLs from `LISTINGS` as placeholders until an admin uploads Cloudinary images.

### 2. Shared typed model and formatting

Add `src/lib/properties.ts`:

- `Property` interface mirroring the D1 row, with `features: string[]` and `gallery_urls: string[]`.
- `PropertyPayload` as the writable fields, plus a client-only `price_amount: number` helper used to compute `price_pkr`/`price_display`. `price_amount` is not a D1 column.
- `PropertyFilters` (`society`, `type`, `status`, `maxPricePkr`, `search`).
- API helpers: `getPublicProperties(filters)`, `getAdminProperties()`, `createAdminProperty(payload)`, `updateAdminProperty(id, payload)`, `deleteAdminProperty(id)`.
- `uploadPropertyImage(files, onProgress)` using `XMLHttpRequest` with `credentials: 'include'` so upload progress can be reported. It posts `multipart/form-data` to `/api/admin/properties/upload`.
- `FALLBACK_PROPERTIES` derived from `LISTINGS`, with negative IDs, for API failure.
- `propertyToWhatsappMessage(property)`.

Add `src/lib/propertyFormat.ts` with browser-independent helpers usable from both client and Worker via relative import in the Worker:

- `parseAmountToPkr(amount, unit)` — accepts `"1.5"`, `"85"`, `"PKR 4.85 Cr"`, commas, and plain numeric amounts.
- `formatPriceDisplay(amount, unit)` — returns `PKR 1.85 Cr`, `PKR 85 Lac`.
- `normalizeSocietyKey(value)` and `propertyMatchesSociety(property, societyName)` — strip parenthetical labels, lowercase, collapse punctuation, and token-match like the existing `listingMatchesSociety`.
- `propertyMatchesPlotFilter(property, filter)` for the existing `PLOT_FILTERS` chips.

### 3. Worker routes and validation

Extend `Env` with `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_UPLOAD_PRESET`.

Remove `PROPERTIES` from `ApiTable`/`API_TABLES`; keep `/api/inquiries` only. Add a typed public `/api/properties` route before the generic table lookup.

Add Worker-side `PropertyRow`, `Property`, `PropertyWriteValues`, `PROPERTY_COLUMNS`, `PROPERTY_SELECT`, and JSON-array parse/map helpers mirroring the society pattern.

Validation rules:

- `title`, `society_name`, `property_type`, `price_display` required.
- `property_type` must be one of `Residential Plot`, `Commercial Plot`, `Plot File`, `Farmhouse`.
- `demand_unit` must be `Lac` or `Cr`; `status` must be `Available`, `Reserved`, or `Sold`.
- Numeric `price_amount` must be finite and non-negative. The Worker recomputes `price_pkr` and `price_display` from `price_amount` + `demand_unit` so stale client text cannot drift; when `price_amount` is omitted on a partial PUT, the Worker derives it from stored `price_pkr` and unit.
- `society_id`, when provided, must reference an existing society.
- `is_verified` and `is_featured` are 0/1.
- `features` and `gallery_urls` accept arrays or JSON strings and are stored as JSON text.

Public filtering is done with parameterized SQL for type/status/max price/search and with `propertyMatchesSociety()` for society labels. `maxPricePkr` is a strict numeric ceiling (`price_pkr <= maxPricePkr`) and wins over `demand` if both are present. The `demand` query parameter accepts the same free-form values as the Quick Finder (`1.5 Cr`, `85 Lac`, plain numbers) via the shared parser. Ordering is `is_featured DESC, id DESC`. The public budget chip is relabeled “Matching plots up to …” to match the strict behavior instead of the old 15% overage.

Admin routes inside `handleAdmin()`:

- `GET/POST /api/admin/properties`
- `PUT/DELETE /api/admin/properties/:id`
- `POST /api/admin/properties/upload`

### 4. Cloudinary upload endpoint

`POST /api/admin/properties/upload` is dispatched through `handleAdmin()`, so it inherits the existing admin guard and returns `403 { error: "Admin access required." }` for non-admins.

- Parse `request.formData()`; accept `file` or `image`.
- Validate MIME type against `image/jpeg`, `image/png`, `image/webp`, `image/avif` and size up to 8 MB.
- Require `CLOUDINARY_CLOUD_NAME`.
- Signed path: `CLOUDINARY_API_KEY` + `CLOUDINARY_API_SECRET` present. Build `folder=yazdani-enterprises/properties`, timestamp, Web Crypto SHA-1 signature, and POST to `https://api.cloudinary.com/v1_1/<cloud_name>/image/upload`.
- Unsigned fallback: only when `CLOUDINARY_UPLOAD_PRESET` is present and signed credentials are absent.
- If neither complete configuration exists, return `500` with: `Cloudinary configuration missing on Worker. Check CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.`
- Return `{ secure_url, public_id, width, height, format }`.
- On DELETE, if `cloudinary_public_id` exists and signed credentials exist, best-effort call Cloudinary `/image/destroy`; row deletion succeeds even if that call fails.

`wrangler.jsonc` comments will document the Cloudinary vars/secrets. No R2 binding will be added.

### 5. Admin Properties Manager

Add `src/components/auth/PropertiesManager.tsx`, styled like `SocietiesManager.tsx` (dark obsidian panels, brushed-gold borders/buttons).

Remove the Properties entry from `MANAGEMENT_SECTIONS` in `AdminDashboard.tsx` and mount `<PropertiesManager />` after `<SocietiesManager />`; leave the Inquiries placeholder card.

The manager provides:

- Load states, error banner, empty state.
- Responsive cards/table with thumbnail, title, society + corridor, type, plot size, price, status badge, verified/featured markers, Edit and Delete actions with confirm.
- Add/Edit form with: Title, Society dropdown from `getAdminSocieties()` (auto-fills corridor), Property Type, Plot Size, numeric Demand + Lac/Cr selector (auto-computed `price_pkr`/`price_display`), Status, Verified checkbox, Featured toggle, Location Details, Description, Features (comma-separated), and Cloudinary upload UI.
- Upload UI: multi-file picker; first file becomes primary image, remaining files become gallery URLs; instant object-URL preview; XHR progress percentage/status; editable image URL field and gallery URL textarea so admins can paste or keep existing URLs.
- `cloudinary_public_id` is captured from the upload response and sent with the property payload so deletion can clean up the asset.
- Busy states prevent double submit; validation errors are shown in the existing feedback banner style.

### 6. Public site integration

`App.tsx` becomes the owner of property filters:

- `propertyFilters: { society: string; type: string; demand: DemandInput }`.
- Existing `demand` state remains and feeds the filter; no duplicated source of truth for demand.
- Fetch properties whenever filters change using `getPublicProperties()`.
- On failure use `FALLBACK_PROPERTIES` and show a non-blocking notice.
- `scrollToListings()` uses `document.getElementById('listings')?.scrollIntoView({ behavior: 'smooth', block: 'start' })` after state updates.
- `handleViewMatchingPlots(society)` sets society to `society.name`, clears type and demand, closes the modal, then scrolls.
- `handleQuickFinderSearch(selection)` sets society (stripped of parentheses), type, and demand, then scrolls.

`HeroSection.tsx`:

- Replace the WhatsApp CTA with a button calling a new `onSearch` prop.
- Keep the compact Quick Finder styling from the current work.
- Pass selected society label, property type, and demand to `onSearch`.

`FeaturedPlots.tsx`, `PlotCard.tsx`, `PlotDetailsModal.tsx`:

- Convert from `Listing` to `Property`.
- `FeaturedPlots` receives `properties`, `loading`, `error`, active filters, and clear callbacks. It keeps the carousel/pagination and `PLOT_FILTERS` chips, applying local `propertyMatchesPlotFilter` filtering on top of server filters. No `filters` column is added: “120–500 Sq Yds” parses `plot_size`, “Commercial Belts” matches `property_type === 'Commercial Plot'`, and “Park & Corner” matches `features`/`location_details` containing `corner` or `park`. Seed data includes those feature tags so the chips have meaningful results.
- Show loading skeletons, live empty state, society/corridor badge, plot size, price, status, and verified/featured markers.
- `PlotCard` renders `image_url` in an `<img loading="lazy">` with a gradient fallback; WhatsApp action uses `propertyToWhatsappMessage(property)`.
- `PlotDetailsModal` shows description, location details, features, gallery thumbnails, price/status, an “Inquire on WhatsApp” button and a “Request Details” phone link.

## Builder callouts

- Keep `src/worker.ts` self-contained regarding imports: use a relative import for `src/lib/propertyFormat.ts` rather than the `@/` alias if Wrangler bundling is uncertain.
- Preserve all existing admin error strings for societies and users; do not refactor them.
- Preserve the compact Quick Finder and Society Details modal layout work already done.
- Static `LISTINGS` images are acceptable as seed placeholders because Cloudinary credentials are not present at migration time.

## Verification plan

- TDD one-off scripts for: property price formatting/normalization, admin form-to-payload computation, public card rendering with an uppercase/legacy property value, and Quick Finder/modal filter + scroll wiring.
- Local D1 migration apply and SQL assertions: table columns, seed count, active-society coverage, featured ordering, empty-table seed guard, and that the rebuilt table no longer has legacy columns such as `slug` or `size_value`.
- Worker route smoke checks: public filters, admin guard 403, CRUD round trip, upload config error, allowed file type/size, and no `env.R2` references.
- Final: `npm run typecheck`, `npm run build`, `npm run lint`, and `wrangler deploy --dry-run --outdir /tmp/opencode/dry-run` if available.
