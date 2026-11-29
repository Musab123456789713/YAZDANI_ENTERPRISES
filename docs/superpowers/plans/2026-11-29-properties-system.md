# Properties Listing System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a complete D1-backed Properties system with guarded Cloudinary uploads, admin CRUD, live public listings, and Quick Finder / society-modal filtering.

**Architecture:** One typed `Property` model is shared by the Worker and client. The Worker replaces its legacy raw properties stub with typed public filters and guarded admin CRUD/upload routes. The public site consumes the typed API, keeps static listings only as a fallback, and routes both Quick Finder and society-modal selections through one filter-and-scroll path in `App.tsx`.

**Tech Stack:** Cloudflare Workers + D1, Vite + React + TypeScript, Tailwind CSS, Cloudinary REST Upload API with Web Crypto SHA-1 signatures, lucide-react/Material icons already in the project.

**Spec:** `docs/superpowers/specs/2026-11-29-properties-system-design.md`

## Global Constraints

- No Cloudflare R2: do not add `env.R2`, R2 bindings, or R2 bucket configuration anywhere.
- Cloudinary upload folder is exactly `yazdani-enterprises/properties`.
- Allowed upload MIME types: `image/jpeg`, `image/png`, `image/webp`, `image/avif`.
- Maximum upload size: 8 MB (`8 * 1024 * 1024` bytes).
- Admin guard error string is exactly `Admin access required.` with status `403`.
- Missing Cloudinary config error is exactly `Cloudinary configuration missing on Worker. Check CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.` with status `500`.
- Property types: `Residential Plot`, `Commercial Plot`, `Plot File`, `Farmhouse`.
- Statuses: `Available`, `Reserved`, `Sold`.
- Demand units: `Lac`, `Cr`.
- Public properties are ordered by `is_featured DESC, id DESC`.
- `price_pkr` is a strict numeric ceiling; no 15% “around budget” overage.
- `price_amount` is client-only and never a D1 column.
- Preserve all existing society/user error strings and the current dark obsidian + brushed-gold styling.
- The repo has no test runner. Use temporary one-off `.tsx`/`.ts` test files in the repo root, bundle with `npx esbuild ... --bundle --platform=node --format=cjs --tsconfig=tsconfig.app.json`, run with `node`, then delete the temporary file.
- Do not commit changes unless the user explicitly asks.

## Review Focus

- **Remote incompatible legacy `PROPERTIES` table:** migration must rebuild the table, not leave legacy `slug`/`size_value` columns; pinned by Task 2 SQL assertions.
- **Non-admin hitting admin CRUD or upload:** must return `403 { error: "Admin access required." }`; pinned by Task 3 and Task 4 route tests.
- **Price amount/unit drift:** `1.85 Cr` must become `18,500,000` / `PKR 1.85 Cr`, `85 Lac` must become `8,500,000` / `PKR 85 Lac`; pinned by Task 1 helper tests and Task 3 roundtrip.
- **Society labels from Quick Finder:** `Gulshan-e-Room (Scheme 33)` must match a property whose `society_name` is `Gulshan-e-Room`; pinned by Task 1 normalization test and Task 7 wiring test.
- **Missing Cloudinary configuration and invalid uploads:** must return actionable JSON instead of crashing; pinned by Task 4 config/validation test.

---

### Task 1: Shared property formatting and matching helpers

**Files:**
- Create: `src/lib/propertyFormat.ts`
- Test: temporary `./.property-format-test.ts` (delete after use)

**Interfaces:**
- Consumes: `PlotFilter` from `src/data/siteContent.ts` (type-only import is acceptable in tests; keep the module browser-independent).
- Produces:
  - `parseAmountToPkr(amount: number | string, unit: 'Lac' | 'Cr'): number | null`
  - `formatPriceDisplay(amount: number | string, unit: 'Lac' | 'Cr'): string`
  - `computePrice(amount: number | string, unit: 'Lac' | 'Cr'): { price_pkr: number; price_display: string } | null`
  - `normalizeSocietyKey(value: string): string`
  - `propertyMatchesSociety(property: { society_name: string; corridor?: string }, societyName: string): boolean`
  - `propertyMatchesPlotFilter(property: { plot_size: string; property_type: string; features: string[]; location_details?: string }, filter: PlotFilter): boolean`

- [ ] **Step 1: Write the failing test**

Test assertions:
- `parseAmountToPkr(1.85, 'Cr') === 18500000`
- `parseAmountToPkr('85', 'Lac') === 8500000`
- `parseAmountToPkr('PKR 4.85 Cr', 'Cr') === 48500000`
- `parseAmountToPkr('', 'Cr') === null`
- `formatPriceDisplay(1.85, 'Cr') === 'PKR 1.85 Cr'`
- `formatPriceDisplay(85, 'Lac') === 'PKR 85 Lac'`
- `computePrice(1.85, 'Cr')` returns both the numeric PKR value and exact display string.
- `normalizeSocietyKey('Gulshan-e-Room (Scheme 33)') === 'gulshan e room'`
- `propertyMatchesSociety({society_name:'Gulshan-e-Room', corridor:'Scheme 33'}, 'Gulshan-e-Room (Scheme 33)') === true`
- `propertyMatchesPlotFilter({plot_size:'240 Sq Yd', property_type:'Residential Plot', features:['Corner'], location_details:''}, 'compact') === true`
- `propertyMatchesPlotFilter({plot_size:'', property_type:'Commercial Plot', features:[], location_details:''}, 'commercial') === true`
- `propertyMatchesPlotFilter({plot_size:'500 Sq Yd', property_type:'Residential Plot', features:['Park Facing'], location_details:''}, 'corner') === true`

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx esbuild ./.property-format-test.ts --bundle --platform=node --format=cjs --outfile=/tmp/opencode/property-format-test.cjs --tsconfig=tsconfig.app.json --log-level=error && node /tmp/opencode/property-format-test.cjs`
Expected: FAIL because `src/lib/propertyFormat.ts` does not exist.

- [ ] **Step 3: Implement `src/lib/propertyFormat.ts`**

Write pure functions with no browser APIs. `compact` means numeric square yards from 120 through 500 inclusive; `commercial` means `property_type === 'Commercial Plot'`; `corner` means features or location details contain `corner` or `park`.

- [ ] **Step 4: Run the test to verify it passes**

Run the same command as Step 2.
Expected: PASS with all assertions.

- [ ] **Step 5: Delete the temporary test file**

Run: `rm -f ./.property-format-test.ts`

---

### Task 2: D1 properties migration and seed data

**Files:**
- Create: `migrations/0006_create_properties.sql`
- Test: temporary `./.properties-migration-test.sh` (delete after use)

**Interfaces:**
- Consumes: existing `SOCIETIES` rows from migrations `0001`–`0005`.
- Produces: a rebuilt `PROPERTIES` table with the exact target schema and seeded rows.

- [ ] **Step 1: Write the failing test**

Create a shell test that runs the local migration and asserts:
- `PRAGMA table_info(PROPERTIES)` contains exactly the target columns and does not contain `slug`, `category`, `size_value`, or `image_urls`.
- `SELECT COUNT(*) FROM PROPERTIES` is greater than 0.
- Every seeded row has a non-empty `title`, `society_name`, `property_type`, `price_display`, and `price_pkr > 0`.
- Seeded rows cover more than one `property_type` and at least one row with `is_featured = 1`.
- Running the seed condition again with rows present does not increase the count (verify by re-executing the seed `INSERT` statement or by checking the migration uses `WHERE NOT EXISTS`).

- [ ] **Step 2: Run the test to verify it fails**

Run: `bash ./.properties-migration-test.sh`
Expected: FAIL because migration `0006` does not exist / table is missing.

- [ ] **Step 3: Implement `migrations/0006_create_properties.sql`**

Follow the `0005` rebuild pattern: `DROP TABLE IF EXISTS PROPERTIES_NEW`, create `PROPERTIES_NEW` with the target schema and CHECK constraints, `DROP TABLE IF EXISTS PROPERTIES`, `ALTER TABLE PROPERTIES_NEW RENAME TO PROPERTIES`, then indexes. Seed only `WHERE NOT EXISTS (SELECT 1 FROM PROPERTIES)` using active societies from `SOCIETIES` and realistic Karachi listings. Use the existing static `LISTINGS` image URLs as `image_url` placeholders. Include `corner`/`park` feature tags on at least one listing and at least one commercial listing.

- [ ] **Step 4: Run the test to verify it passes**

Run: `bash ./.properties-migration-test.sh`
Expected: PASS with all assertions.

- [ ] **Step 5: Delete the temporary test file**

Run: `rm -f ./.properties-migration-test.sh`

---

### Task 3: Worker public properties API and typed model

**Files:**
- Modify: `src/worker.ts` (Env, types, constants, helpers, public route, legacy stub removal)
- Test: temporary `./.worker-public-properties-test.ts` (delete after use)

**Interfaces:**
- Consumes: `./lib/propertyFormat` via relative import; D1 binding `env.DB`.
- Produces:
  - `PropertyRow`, `Property`, `PropertyWriteValues`
  - `PROPERTY_COLUMNS`, `PROPERTY_SELECT`, `PROPERTY_WRITE_COLUMNS`
  - `GET /api/properties` returning `Property[]`
  - Public filters `society`, `type`, `status`, `maxPricePkr`, `demand`, `search`

- [ ] **Step 1: Write the failing test**

Test assertions:
- Worker source no longer maps `/api/properties` in `API_TABLES`.
- Worker source contains a `pathname === '/api/properties'` branch before the `API_TABLES[pathname]` lookup.
- Worker source contains `ORDER BY is_featured DESC, id DESC` for public properties.
- Worker source parses `maxPricePkr` and `demand` query parameters and uses `price_pkr <= ?`.
- Worker source uses `propertyMatchesSociety` for the `society` filter.
- Worker source contains no `env.R2` or `R2` binding references.

- [ ] **Step 2: Run the test to verify it fails**

Run the esbuild/node harness command from Task 1 with this test file.
Expected: FAIL on the first missing worker change.

- [ ] **Step 3: Implement the typed Worker properties model and public route**

Add Env Cloudinary vars here as well, even though upload behavior lands in Task 4:
`CLOUDINARY_CLOUD_NAME?`, `CLOUDINARY_API_KEY?`, `CLOUDINARY_API_SECRET?`, `CLOUDINARY_UPLOAD_PRESET?`.

Add `PropertyRow`, `Property`, `PropertyWriteValues`, `PROPERTY_COLUMNS`, `PROPERTY_SELECT`, `PROPERTY_WRITE_COLUMNS`, JSON-array parse/map helpers, and `listPublicProperties(env, url)`. Remove `'PROPERTIES'` from `ApiTable`/`API_TABLES` but keep `/api/inquiries`.

- [ ] **Step 4: Run the test to verify it passes**

Run the same harness command.
Expected: PASS.

- [ ] **Step 5: Run a local Worker smoke test**

Start `npx wrangler dev --local --port 8787` in the background, then request:
- `GET http://127.0.0.1:8787/api/properties` → 200 JSON array.
- `GET http://127.0.0.1:8787/api/properties?society=Gulshan-e-Room%20(Scheme%2033)` → only matching societies.
- `GET http://127.0.0.1:8787/api/properties?maxPricePkr=20000000` → every result has `price_pkr <= 20000000`.
Stop the dev server after the checks.

---

### Task 4: Worker admin CRUD and Cloudinary upload

**Files:**
- Modify: `src/worker.ts`
- Test: temporary `./.worker-admin-properties-test.ts` (delete after use)

**Interfaces:**
- Consumes: `requireAdmin()`, `json()`, `methodNotAllowed()`, typed property helpers from Task 3, `computePrice()` from `./lib/propertyFormat`.
- Produces:
  - `GET/POST /api/admin/properties`
  - `PUT/DELETE /api/admin/properties/:id`
  - `POST /api/admin/properties/upload`
  - `uploadToCloudinary(formData, env)`, `destroyCloudinaryAsset(publicId, env)`

- [ ] **Step 1: Write the failing test**

Test assertions:
- Worker source dispatches `/api/admin/properties`, `/api/admin/properties/:id`, and `/api/admin/properties/upload` from inside `handleAdmin()`.
- Worker source calls `requireAdmin()` before all new admin branches.
- Worker source contains the exact missing-config error string from Global Constraints.
- Worker source uses `https://api.cloudinary.com/v1_1/` and `image/upload`.
- Worker source uses `crypto.subtle.digest('SHA-1', ...)`.
- Worker source validates the four allowed MIME types and `8 * 1024 * 1024`.
- Worker source posts to `image/destroy` only when `cloudinary_public_id` and signed credentials are present.
- Worker source has no `env.R2`.

- [ ] **Step 2: Run the test to verify it fails**

Run the esbuild/node harness command.
Expected: FAIL on the first missing admin branch.

- [ ] **Step 3: Implement `readPropertyValues()` and admin CRUD**

Support partial PUT by falling back to existing row values. Validate title, society_name, property_type, demand_unit, status, price_amount, society_id, booleans, features, and gallery_urls. Recompute `price_pkr` and `price_display` with `computePrice()`. Store JSON arrays as text. Preserve exact error style: trailing periods and human-readable messages.

- [ ] **Step 4: Implement Cloudinary upload and destroy**

Parse `request.formData()`, accept `file` or `image`, validate type/size, require `CLOUDINARY_CLOUD_NAME`, then choose signed credentials if `CLOUDINARY_API_KEY` + `CLOUDINARY_API_SECRET` exist, otherwise unsigned `CLOUDINARY_UPLOAD_PRESET`. Build the signature over alphabetically ordered signed params (`folder`, `timestamp`, optional `public_id`) plus `api_secret`, SHA-1 hex encode, and return `{ secure_url, public_id, width, height, format }`. On delete, best-effort destroy; never fail row deletion because Cloudinary destroy failed.

- [ ] **Step 5: Run the test to verify it passes**

Run the same harness command.
Expected: PASS.

- [ ] **Step 6: Run local admin route smoke checks**

With `wrangler dev --local` running:
- Unauthenticated `GET /api/admin/properties` → `403` and exact `Admin access required.`
- Unauthenticated `POST /api/admin/properties/upload` → `403` and exact `Admin access required.`
- With a valid admin session cookie, create, update, list, and delete one property; assert each response shape and D1 row state.
- With Cloudinary vars unset, authenticated upload → `500` and exact missing-config error.

---

### Task 5: Client properties API and fallback data

**Files:**
- Create: `src/lib/properties.ts`
- Test: temporary `./.properties-api-test.ts` (delete after use)

**Interfaces:**
- Consumes: `apiRequest()` from `src/lib/auth.ts`, `LISTINGS` from `src/data/siteContent.ts`, helpers from Task 1.
- Produces: `Property`, `PropertyWrite`, `PropertyFilters`, `PropertyStatus`, `CloudinaryUploadResult`, `QuickFinderSelection`, all API functions listed below, `FALLBACK_PROPERTIES`, `propertyToWhatsappMessage()`.

- [ ] **Step 1: Write the failing test**

Test assertions:
- `FALLBACK_PROPERTIES` has the same length as `LISTINGS` and each fallback has negative `id`, non-empty `society_name`, and parsed `features`.
- `propertyToWhatsappMessage()` includes the property title and society.
- Source contains `getPublicProperties`, `getAdminProperties`, `createAdminProperty`, `updateAdminProperty`, `deleteAdminProperty`, and `uploadPropertyImage`.
- `uploadPropertyImage` uses `XMLHttpRequest`, `withCredentials = true`, and `/api/admin/properties/upload`.

- [ ] **Step 2: Run the test to verify it fails**

Run the esbuild/node harness command.
Expected: FAIL because `src/lib/properties.ts` does not exist.

- [ ] **Step 3: Implement `src/lib/properties.ts`**

Use `apiRequest<T>()` for JSON endpoints. Build query strings from defined filters only. `uploadPropertyImage(file, onProgress)` uses XHR progress events and rejects with the parsed `{ error }` message. Derive fallback properties from `LISTINGS` without mutating static data.

- [ ] **Step 4: Run the test to verify it passes**

Run the same harness command.
Expected: PASS.

- [ ] **Step 5: Delete the temporary test file**

Run: `rm -f ./.properties-api-test.ts`

---

### Task 6: Admin Properties Manager

**Files:**
- Create: `src/components/auth/PropertiesManager.tsx`
- Modify: `src/components/auth/AdminDashboard.tsx` (remove Properties placeholder, mount manager)
- Test: temporary `./.properties-manager-test.tsx` (delete after use)

**Interfaces:**
- Consumes: Task 5 API helpers/types, Task 1 `computePrice()`, `getAdminSocieties()` from `src/lib/societies.ts`, existing `Icon` component and admin styling patterns.
- Produces: default export `PropertiesManager`, `Add Property` form, edit/delete actions, Cloudinary upload UI.

- [ ] **Step 1: Write the failing test**

Render `PropertiesManager` with a stubbed fetch response and assert:
- Markup contains `Properties Management`, `Add Property`, `Title`, `Society`, `Property Type`, `Plot Size`, `Location Details`, `Description`, `Features`, and `Cloudinary Image`.
- Markup contains all four property type options and all three statuses.
- Source contains `<input type="file"`, `accept="image/jpeg,image/png,image/webp,image/avif"`, `uploadPropertyImage(`, and `computePrice(`.
- `AdminDashboard.tsx` no longer renders `MANAGEMENT_SECTIONS` with a Properties entry and mounts `<PropertiesManager />`.

- [ ] **Step 2: Run the test to verify it fails**

Run the esbuild/node harness command.
Expected: FAIL because manager does not exist.

- [ ] **Step 3: Implement `PropertiesManager.tsx`**

Mirror `SocietiesManager.tsx` structure. Form state includes `price_amount`, `demand_unit`, `image_url`, `cloudinary_public_id`, `gallery_urls`, `features` as a comma-separated string, and upload progress. First selected file becomes the primary image; additional files append gallery URLs. Auto-fill corridor when society changes. Submit via `createAdminProperty`/`updateAdminProperty` with `computePrice()` applied. Delete uses `window.confirm`.

- [ ] **Step 4: Implement dashboard wiring**

Remove the Properties object from `MANAGEMENT_SECTIONS`; keep Inquiries as a placeholder. Mount `<PropertiesManager />` after `<SocietiesManager />`.

- [ ] **Step 5: Run the test to verify it passes**

Run the same harness command.
Expected: PASS.

- [ ] **Step 6: Delete the temporary test file**

Run: `rm -f ./.properties-manager-test.tsx`

---

### Task 7: Public listings, Quick Finder, and society-modal wiring

**Files:**
- Modify: `src/App.tsx`, `src/components/home/HeroSection.tsx`, `src/components/home/FeaturedPlots.tsx`, `src/components/home/PlotCard.tsx`, `src/components/home/PlotDetailsModal.tsx`
- Test: temporary `./.public-properties-test.tsx` (delete after use)

**Interfaces:**
- Consumes: Task 5 API helpers/types, Task 1 `propertyMatchesPlotFilter()`/`propertyMatchesSociety()`, `demandToPkr()` from `src/data/siteContent.ts`.
- Produces:
  - `HeroSection` prop `onSearch(selection: QuickFinderSelection): void`
  - `FeaturedPlots` props `properties`, `loading`, `error`, `filters`, `onClearSociety`, `onClearDemand`, `onClearType`
  - `PlotCard`/`PlotDetailsModal` consume `Property` instead of `Listing`
  - `App.tsx` owns `propertyFilters` and `scrollToListings()`

- [ ] **Step 1: Write the failing test**

Render `HeroSection` and `FeaturedPlots` and assert:
- Hero CTA is a button whose source calls `onSearch` with `society`, `propertyType`, and `demand`.
- Hero source no longer builds a WhatsApp URL for `Search Verified Plots`.
- `FeaturedPlots` source no longer imports `LISTINGS` or `getListingPricePkr`.
- `PlotCard` source contains `<img` and `loading="lazy"`.
- `PlotCard` source uses `propertyToWhatsappMessage(property)` and does not contain the hardcoded `wa.me/923001234567`.
- `App.tsx` source contains `getPublicProperties(`, `scrollToListings()`, and two call sites that set filters then scroll (`handleQuickFinderSearch`, `handleViewMatchingPlots`).
- `App.tsx` source passes `onSearch` to `HeroSection` and `properties` to `FeaturedPlots`.

- [ ] **Step 2: Run the test to verify it fails**

Run the esbuild/node harness command.
Expected: FAIL on the first missing wiring change.

- [ ] **Step 3: Implement App state and filtering**

Add `propertyFilters: { society: string; type: string; demand: DemandInput }`. Fetch with `getPublicProperties({ society, type, maxPricePkr: demandToPkr(demand) ?? undefined })` whenever filters change; use `FALLBACK_PROPERTIES` on error and show a non-blocking notice. `handleViewMatchingPlots(society)` sets society to `society.name`, clears type/demand, closes the modal, then scrolls. `handleQuickFinderSearch(selection)` strips parenthetical society labels, sets all three filters, then scrolls.

- [ ] **Step 4: Implement Hero Quick Finder search button**

Replace the WhatsApp `<a>` with a `<button type="button">` that calls `onSearch({ society, propertyType, demand })`. Keep the compact card styling and matte gold CTA.

- [ ] **Step 5: Implement public property cards and modal**

Convert `FeaturedPlots`, `PlotCard`, and `PlotDetailsModal` from `Listing` to `Property`. Keep carousel/pagination and `PLOT_FILTERS`, applying `propertyMatchesPlotFilter()` locally. Show loading skeletons, live empty state, society/corridor badge, plot size, price, status badge, and verified/featured markers. `PlotDetailsModal` shows description, location details, features, gallery thumbnails, WhatsApp CTA, and Request Details phone link.

- [ ] **Step 6: Run the test to verify it passes**

Run the same harness command.
Expected: PASS.

- [ ] **Step 7: Delete the temporary test file**

Run: `rm -f ./.public-properties-test.tsx`

---

### Task 8: Final verification and cleanup

**Files:**
- No production files expected. Verify working tree against the spec.

**Interfaces:**
- Consumes: all prior tasks.
- Produces: verified clean typecheck/build/lint and no temporary files.

- [ ] **Step 1: Check for forbidden R2 usage**

Run: `grep -R "env\.R2\|R2Bucket\|r2_bucket" src migrations wrangler.jsonc`
Expected: no matches.

- [ ] **Step 2: Check temporary files are gone**

Run: `git status --short`
Expected: only intended source/migration/doc changes; no `./.*-test.*` files.

- [ ] **Step 3: Run typecheck**

Run: `npm run typecheck`
Expected: exit 0, no output.

- [ ] **Step 4: Run build**

Run: `npm run build`
Expected: exit 0 with a successful Vite build.

- [ ] **Step 5: Run lint**

Run: `npm run lint`
Expected: exit 0 with no warnings or errors.

- [ ] **Step 6: Run Worker dry-run if available**

Run: `npx wrangler deploy --dry-run --outdir /tmp/opencode/properties-dry-run`
Expected: exit 0.

---

## Self-Review Notes

- Every spec requirement maps to a task: schema/seed (Task 2), Cloudinary upload/config (Task 4), public/admin APIs (Tasks 3–4), admin manager (Task 6), public cards (Task 7), filtering/scroll (Task 7), final commands (Task 8).
- All function names and prop names are defined before their consumers use them.
- Review Focus items are pinned by tests in Tasks 1–4 and Task 7.
- No commit steps are included because the user has not authorized commits.
