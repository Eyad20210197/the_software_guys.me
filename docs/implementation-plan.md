# Full implementation plan

Status: approved project direction, with the foundation already implemented.

This plan turns the product roadmap into independently verifiable delivery phases. A phase is
complete only when its database migration, API behavior, web experience, permission checks,
Arabic/English behavior, and automated tests pass together. Unfinished or unpublished content
must never appear on the public site.

## Product principles

- Build one modular monolith: the Next.js web app and Express API remain independently deployable.
- Keep PostgreSQL access inside API repositories; services own business rules and transactions.
- Enforce permissions and record ownership in the API, never only in the user interface.
- Treat Arabic and English as first-class content, including RTL layout and language alternatives.
- Keep public visitors account-free. Staff functionality lives behind revocable sessions.
- Preserve audit history and prefer archive/restore over destructive deletion.
- Do not publish invented projects, screenshots, metrics, testimonials, or endorsements.

## Phase 0 - Foundation (complete)

Outcome: both applications can be developed, built, tested, and deployed independently.

Included:

- npm workspaces, pinned dependencies, linting, and Node 24 runtime contract.
- Next.js web shell and Express API shell.
- PostgreSQL/Sequelize connection and Umzug migration runner.
- Health, readiness, safe JSON errors, configuration validation, and graceful shutdown.
- Dockerfiles and deployment preparation documentation.

Exit gate still requiring an environment with infrastructure: run the migration runner against a
real PostgreSQL instance and verify both Docker images. These checks do not block local feature
development, but they block production launch.

## Phase 1 - Identity, authorization, and application shells

Implementation status: application code and automated checks complete; live PostgreSQL migration,
HTTPS cookie, and interactive browser verification remain open environment gates.

Outcome: invited staff can sign in safely and see only the application areas their role permits.

Backend scope:

- `users`, `invitations`, `sessions`, and append-only `audit_events` tables.
- Roles: `platform-admin`, `marketing-manager`, `sales-manager`, `sales-employee`.
- One-time, expiring invitations; password setup; sign-in; sign-out; current-session endpoint.
- Opaque session tokens stored as hashes, revocation, expiry, and revocation on deactivation.
- Last-administrator protection, centralized authentication/authorization middleware, and stable
  error envelopes.
- Bootstrap the first administrator through an explicit operational command, never seed/demo data.

Web scope:

- Locale routing and translation dictionaries for Arabic and English; Arabic is the first-visit
  default and uses RTL.
- Public site shell plus protected staff sign-in and role-aware dashboard shell.
- Accessible loading, empty, validation, forbidden, and recoverable error states.
- API client/session handling without exposing secrets or authorization decisions to the browser.

Exit gate:

- Invitation-to-sign-in works end to end.
- Revoked, expired, and deactivated sessions are rejected.
- Every role has positive and negative permission tests.
- The final administrator cannot be deactivated.
- Security-sensitive actions create audit events that staff cannot mutate.

## Phase 2 - Projects, media, and public case studies

Implementation status: application code, local migration, automated checks, staff authoring, and
public case-study interfaces complete; interactive browser acceptance remains.

Outcome: authorized content staff can create a bilingual project, preview it, and publish a valid
case study that visitors can browse.

Backend scope:

- Projects with separate development and publication states, translations, services/technology,
  ordered media, SEO fields, slugs, attribution, and publication timestamps.
- Media metadata plus a storage adapter suitable for persistent production storage.
- Draft validation, publish/unpublish, archive/restore, preview authorization, and public read APIs.

Web scope:

- Project list/detail management screens, bilingual editor, media ordering, validation summary,
  preview, and publication controls.
- Localized public work index and case-study pages with responsive image treatment.
- Hidden empty sections, metadata, canonical URLs, and language alternatives.

Exit gate: a marketing manager can publish a complete bilingual project and a public visitor can
view both locales, while drafts and incomplete translations remain private.

## Phase 3 - Project inquiry wizard

Implementation status: application code, PostgreSQL migration/rollback, public wizard, staff inbox,
automated checks, and Docker-backed English/Arabic submission paths complete; interactive visual
browser acceptance remains.

Outcome: a visitor can submit a useful project request without creating an account, and sales can
receive it without losing attribution or draft context.

Backend scope:

- Versioned wizard definitions, localized questions/options, conditional branches, and server-side
  validation.
- Inquiry drafts, final submissions, source/UTM capture, optional project/customer relationship,
  duplicate signals, consent fields, and lifecycle timestamps.
- Layered spam controls: rate limits, honeypot/timing signals, payload limits, and auditable review
  outcomes. Do not silently discard a legitimate request.

Web scope:

- Mobile-first, accessible, bilingual branching wizard with progress, back/forward navigation,
  optional budget, draft recovery, review, success, and recoverable failure states.
- Contextual entry points from services and case studies.

Exit gate: representative paths in both languages produce validated inquiries; refresh/draft
recovery works; spam controls and duplicate signals have deterministic tests.

## Phase 4 - Sales workspace

Implementation status: application code, PostgreSQL migration/rollback, scoped APIs, bilingual
sales workspace, automated isolation checks, indexed query plans, and a Docker-backed
submit/assign/note/follow-up/deal milestone complete. Final browser acceptance using a published
project remains.

Outcome: managers can triage and assign inquiries, and employees can manage only their assigned
commercial work.

Backend scope:

- Customers, inquiry ownership, assignment history, notes, follow-ups, deals, stage history, and
  archive/restore.
- Transactional assignment/reassignment and stage changes with audit events.
- Manager department scope and employee record-ownership enforcement in every list/detail/mutation.
- Filtered, paginated inbox and follow-up queries with indexes based on measured query plans.

Web scope:

- Sales inbox, filters, assignment workflow, inquiry/customer/deal detail, activity timeline,
  follow-up queue, and deal pipeline.
- Role-specific navigation and helpful empty states without exposing inaccessible record counts.

Exit gate: the first vertical milestone passes end to end: publish project, submit inquiry, assign
it, and record a follow-up. Cross-employee and cross-role access isolation has integration tests.

## Phase 5 - Marketing content and public experience

Implementation status: application code, PostgreSQL migration/rollback, bilingual CMS, API-driven
public homepage/pages, metadata, sitemap, robots, social preview, automated checks, and Docker HTTP
smoke checks complete; final keyboard, visual, and performance-budget browser acceptance remains.

Outcome: the public site is fully content-managed, bilingual, discoverable, and conversion-ready.

Backend scope:

- Localized services, product summaries, site settings, reusable page sections, navigation, and SEO
  metadata with publication workflows.
- Sitemap-facing public queries and controlled content archive/restore.

Web scope:

- Replace hard-coded homepage content with published API content and resilient caching.
- Complete home, services, work, products, about, contact, legal, not-found, and error experiences.
- Structured data, sitemap, robots policy, locale alternatives, social previews, accessibility, and
  performance budgets.

Exit gate: editors can manage all agreed public copy without a deployment; both locales pass
content, keyboard, responsive, metadata, and unpublished-content checks.

## Phase 6 - Reporting and measurement

Implementation status: application code, PostgreSQL migration/rollback, privacy-limited visitor
capture, role-scoped reports, bilingual report workspace, CSV export, automated scope checks, and
Docker-backed reconciliation smoke checks complete; final interactive browser acceptance remains.

Outcome: each role can see trustworthy, appropriately scoped visitor, inquiry, and sales outcomes.

Included:

- Privacy-conscious event capture with documented metric definitions and retention.
- Conversion funnel, inquiry-source, response/follow-up, pipeline, and actual deal-outcome reports.
- Platform-wide, department, aggregate-marketing, and own-record scopes from the permission matrix.
- Date ranges, empty/sparse data behavior, CSV export where authorized, and indexed aggregate
  queries verified with realistic data volumes.

Exit gate: report totals reconcile with source records and no role can infer unauthorized private
records through filters, counts, exports, or raw metrics.

## Phase 7 - Launch hardening and operations

Implementation status: production topology, Cloudinary storage adapter, reverse-proxy handling,
container health checks, security headers, environment templates, and deployment/rollback runbook
complete in code. Real Vercel, Coolify, Cloudinary, DNS, backup/restore, and browser/device evidence
remain environment gates and cannot be completed without production account access and secrets.

Outcome: the verified product can be operated and recovered safely in production.

Included:

- Real approved bilingual content and publication permissions.
- Full browser/device visual QA, accessibility audit, security review, dependency review, load and
  resource checks, observability, alerting, and log redaction.
- Production image builds, reverse-proxy/cookie/CSRF verification, migration and rollback procedure,
  off-server backups, and isolated restore rehearsal.
- Runbooks for first-admin bootstrap, invitation recovery, incident response, content rollback,
  session revocation, and deployment rollback.

Exit gate: all launch checks in `deployment.md` have recorded evidence and the restore rehearsal
has succeeded. Known vulnerabilities have a documented reachability decision or remediation.

## Delivery workflow for every phase

1. Write the feature contract: user outcome, fields, endpoints, permissions, ownership, locale and
   accessibility behavior, migrations, and acceptance checks.
2. Add migrations and repository integration tests before depending on new persistence behavior.
3. Build route/controller/service/repository slices and test both allowed and denied cases.
4. Build the corresponding web flow, including loading, empty, invalid, forbidden, and failure
   states rather than only the happy path.
5. Run lint, API tests, production web build, targeted browser QA, and migration up/down checks.
6. Update verification evidence and mark the phase complete only after its exit gate passes.

## Explicitly deferred scope

The LMS, SRS builder, quotations, chatbot, customer portal, and external-channel integrations are
future products. They are not prerequisites for this implementation and should not expand a phase
without a separate approved contract.
