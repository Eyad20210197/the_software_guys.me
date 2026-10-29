# Foundation verification

Verified on 2026-09-06 with Node 24.15.0:

- Production Next.js build passed after migration to JavaScript/JSX.
- ESLint passed. Current checks cover JavaScript and JSX syntax/basic rules;
  framework-specific lint plugins were omitted because their peer ranges reject ESLint 10.
- Thirty-one API tests passed: foundation behavior plus Identity model/service/route checks for audit
  timestamp defaults, cookie flags,
  origin validation, safe validation errors, credential ambiguity, invitation reuse, role denial,
  session revocation and final-administrator protection.
- Tests inject the database health function; they do not establish database integration.
- The production web build passed with static Arabic/English public, sign-in, and staff routes plus
  the dynamic invitation-acceptance route. Arabic markup is server-rendered with RTL direction.
- Production HTTP smoke checks passed: `/` redirects to `/ar`; Arabic and English sign-in responses
  contain the correct `lang`, `dir`, localized metadata, and localized form copy.
- Phase 2 migrations ran successfully in Docker, all three project tables and the service/technology
  taxonomy columns exist, the public empty-list endpoint returned 200, and project permission,
  publication, and locale-isolation service tests passed.
- Project update locking is regression-tested so optional media joins cannot cause PostgreSQL lock
  errors.
- Multipart media upload is regression-tested with one file and all five metadata fields.
- The latest Phase 2 migration was reverted and reapplied successfully against the empty local
  projects dataset.
- Phase 2 web implementation includes role-aware project management, bilingual authoring,
  accessible image upload and ordering, draft preview, lifecycle controls, a localized public work
  index, and localized case-study routes.
- Docker HTTP smoke checks confirm that both public portfolio locales render translated content and
  expose a visible link to the other locale.
- Phase 3 adds a versioned bilingual inquiry definition, token-protected recoverable drafts,
  conditional final validation, consent and attribution capture, retained spam review, duplicate
  signals, and a role-limited staff inbox.
- Phase 3 unit checks cover definition locale isolation, draft token isolation, conditional fields,
  normalization, duplicate and honeypot outcomes, per-IP rate limiting, and allowed/denied inbox
  roles.
- The inquiry migration applied successfully to PostgreSQL 17, its seeded definition remained a
  JSONB object with valid Arabic content, and the migration was reverted and reapplied cleanly.
- Docker-backed English and Arabic inquiry submissions completed successfully. The temporary
  inquiry/draft rows were removed afterward; their submission events remain in the intentionally
  append-only audit log.
- Both `/en/start-project` and `/ar/start-project` returned HTTP 200 from the production-built web
  container, and all web, API, and PostgreSQL containers were healthy.
- Phase 4 adds customers, inquiry owners and assignment history, attributed notes, follow-ups,
  deals, immutable stage history, and transactional lifecycle audit events. Platform administrators
  and sales managers have organization-wide sales scope; employees are restricted to their current
  ownership ID, and marketing is denied private sales data.
- Phase 4 service checks cover transactional assignment/customer linking, ambiguous cross-employee
  404 responses, employee list scoping, follow-up completion, deal stage history, manager-only
  archive/restore, and marketing-role denial.
- The Phase 4 migration applied, reverted, and reapplied successfully against PostgreSQL 17 while
  preserving the existing Ahmed inquiry as unassigned.
- A Docker-backed HTTP milestone submitted a temporary inquiry, assigned it to John, added an
  attributed note, scheduled and completed a follow-up, created a deal, and moved it to proposal.
  Temporary business rows were removed; append-only audit events remain as verification evidence.
- PostgreSQL `EXPLAIN` selected `inquiries_active_owner_submitted`,
  `follow_ups_owner_status_due`, and `deals_active_owner_stage` for the representative scoped
  queues when sequential scans were disabled to confirm index eligibility on the small local data
  set.
- The production-built English and Arabic staff routes returned HTTP 200, the scoped admin inbox
  returned the preserved inquiry, and the API, web, and PostgreSQL containers were healthy.
- Phase 5 adds reusable bilingual page, section, service, product, navigation, and site-setting
  records with draft/published/archived lifecycles and transactionally appended audit events.
- Existing approved homepage, service, and navigation copy was promoted into published content;
  no invented products, testimonials, metrics, or legal claims were seeded.
- Thirty-five API tests now pass, including content-role denial, unpublished-content isolation,
  bilingual page publication checks, and locale-only public responses.
- The content migration applied, reverted, and reapplied against PostgreSQL 17. The migration check
  also hardened the Phase 4 rollback to clear customer references before customer-table removal.
- Live Arabic and English content APIs returned their localized hero copy, four services, and five
  navigation entries. `/ar`, `/en`, `/en/services`, `/ar/about`, `/sitemap.xml`, and `/robots.txt`
  returned HTTP 200; the staff content endpoint returned `401` without a session.
- An authenticated administrator CMS request returned all 21 initial managed records and the
  verification session was signed out afterward. Both localized Open Graph image routes returned
  HTTP 200 with `image/png`, and public content returned `max-age=60` with stale revalidation.
- Phase 6 adds allow-listed, session-scoped visitor measurement without names, contact details,
  raw IP addresses, full referrer URLs, request bodies, or user agents. The 395-day event retention
  and every metric definition are recorded in `docs/features/reporting.md`.
- Reporting APIs enforce platform, aggregate-marketing, sales-department, and own-record scopes;
  marketing responses omit response activity and deal values, employees receive no visitor data,
  and CSV exports contain only the same authorized aggregates.
- Thirty-eight API tests pass, including capture minimization, marketing redaction, employee
  ownership scope, and denied-role reporting checks.
- The Phase 6 migration applied, reverted, and reapplied against PostgreSQL 17. A rolled-back
  50,000-event measurement set confirmed the date-range aggregate uses
  `analytics_events_occurred_name`; no synthetic measurement rows were retained.
- A Docker-backed smoke check captured a temporary event, authenticated as the administrator,
  reconciled the platform report, and returned a UTF-8 CSV. The temporary event was removed and
  the API, web, and PostgreSQL containers remained healthy.
- The public web now renders marketing copy from cached public API queries, includes localized
  canonical/language metadata, Organization structured data, sitemap/robots policies, localized
  social previews, and branded recoverable error/not-found states.

## Outstanding checks

- The local Docker Compose images, PostgreSQL connectivity, and Phase 5 migration rollback were
  verified on 2026-09-06. A full database backup/restore rehearsal remains unverified.
- Browser visual QA and shared VPS capacity are unverified.
- Identity, Projects, Inquiries, Sales, and Marketing Content are implemented in application code, but their HTTPS cookie flow
  and full interactive browser acceptance still need production-like verification. Later business
  features are not implemented; do not deploy as a finished platform.
- Root .next build files were removed from Git tracking in the subsequent cleanup.
  Local build files remain on disk; root and nested .next directories are ignored.

## Dependency audit

npm audit --omit=dev reports two moderate entries: Sequelize and its transitive uuid dependency.
Underlying advisory: https://github.com/advisories/GHSA-w5hq-g745-h8pq
The report concerns buffer bounds in uuid v3/v5/v6 when a buffer is supplied.
Do not assume all Sequelize usage is affected, or dismiss it without checking reachability.
Latest stable Sequelize installed: 6.37.8. The automatic fix proposes obsolete Sequelize 3.30.0;
that downgrade was not applied. Resolve with a maintained fix or reviewed compatible remediation
and integration tests before launch. No forced transitive-major override was introduced.

## Phase 7 deployment preparation & ImageKit integration

- ImageKit SDK is pinned in the API. A signed server-side storage adapter accepts only the
  existing JPEG/PNG/WebP allow-list, returns automatic quality/format CDN URLs, and deletes files
  when a failed upload must be removed. The API secret key is never sent to the browser.
- Local storage remains the default for development. Production configuration validates ImageKit
  credentials when `STORAGE_PROVIDER=imagekit`. Cloudinary is completely removed.
- The Coolify production Compose definition supports Supabase managed PostgreSQL, runs migrations before the
  API, adds readiness health checks and graceful stop time, and enables one explicitly bounded
  reverse-proxy hop. The Vercel build allows ImageKit image delivery and adds referrer, framing,
  MIME-sniffing, and device-permission response headers.
- Production API requests receive correlation IDs and emit structured duration/status logs without
  query strings, cookies, bodies, contact data, or IP addresses.
- Forty-one API tests pass, including the ImageKit adapter, duplicate image deduplication, and redacted request-logging contracts. Root lint, the production
  Next.js build, and production Compose configuration validation pass.
- `npm audit --omit=dev` continues to report the two moderate Sequelize/transitive UUID findings.
  The affected UUID buffer-writing APIs are not called by this application. npm proposes an unsafe
  Sequelize 3 downgrade, so no forced fix was applied; recheck for a maintained upstream resolution
  before launch.
- Existing Arabic application content was not rewritten. `docs/content-language.md` records the
  Egyptian Arabic youth-tone requirement for any future new copy.
