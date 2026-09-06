# Foundation verification

Verified on 2026-09-06 with Node 24.15.0:

- Production Next.js build passed after migration to JavaScript/JSX.
- ESLint passed. Current checks cover JavaScript and JSX syntax/basic rules;
  framework-specific lint plugins were omitted because their peer ranges reject ESLint 10.
- Twenty-five API tests passed: foundation behavior plus Identity model/service/route checks for audit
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

## Outstanding checks

- The local Docker Compose images, PostgreSQL connectivity, and forward migration were verified on
  2026-09-06. Migration rollback and database restore rehearsal remain unverified.
- Browser visual QA and shared VPS capacity are unverified.
- Identity, Projects, and Inquiries are implemented in application code, but their HTTPS cookie flow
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
