# Marketing content and public experience contract

Status: Phase 5 implementation in progress.

## Outcome

Marketing staff can maintain bilingual public copy without deploying code. Public visitors receive
only published Arabic or English records, with responsive navigation, metadata, locale alternatives,
structured data, sitemap and robots behavior.

## Content model

`content_items` stores reusable records with a stable key, kind, placement, order, icon hint,
optional link, and publication lifecycle. Supported kinds are `page`, `section`, `service`,
`product`, `navigation`, and `setting`.

`content_translations` stores Arabic and English label, title, accent, summary, body, call-to-action,
repeatable text items, and SEO title/description. Both translations are created with every item.

The migration promotes the already approved homepage/navigation/service copy into published
records. It does not seed invented products, legal advice, testimonials, metrics, or client claims.

## API

Public:

- `GET /api/v1/content/home?locale=ar|en`
- `GET /api/v1/content/pages/:key?locale=ar|en`
- `GET /api/v1/content/index?locale=ar|en`

Staff (`platform-admin` and `marketing-manager` only):

- `GET /api/v1/staff/content`
- `POST /api/v1/staff/content`
- `PUT /api/v1/staff/content/:contentId`
- `POST /api/v1/staff/content/:contentId/publish|unpublish|archive|restore`

Keys are unique within their content kind and use lowercase URL-safe words separated by hyphens. A record cannot be published until its
Arabic and English titles are complete. Page records also require SEO title and description in both
languages. Lifecycle changes and edits append audit events.

## Public behavior

- Homepage sections, navigation, services, and product summaries come from the public API.
- Empty unpublished collections are omitted rather than replaced with fabricated content.
- Public page routes render published `page` records only.
- Metadata uses published SEO fields and includes canonical and Arabic/English alternatives.
- Sitemap includes localized home, inquiry, project, and published content-page URLs.
- Robots allows public pages and disallows staff/API paths.
- Branded not-found and recoverable error states work in both directions and at mobile widths.

## Acceptance checks

- Content roles can create, edit, publish, unpublish, archive, and restore content.
- Sales roles receive `403` for every staff content endpoint.
- Draft, incomplete, and archived content never appears through public endpoints.
- Public endpoints return only the requested locale, in deterministic order.
- Audit events are written transactionally with mutations.
- API tests, migration up/down, production web build, and Docker-backed public/staff flows pass.
