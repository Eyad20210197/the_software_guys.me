# Projects feature contract

Status: application implementation complete; interactive browser acceptance remains.

## User outcome

Platform administrators and marketing managers can prepare bilingual portfolio projects, attach
accessible images, preview drafts, and control publication. Public visitors can retrieve only
published projects in their requested locale.

## Data contract

- `projects`: stable slug, separate development/publication statuses, featured flag, service and
  technology tags, publication time, editor attribution, and timestamps.
- `project_translations`: one Arabic and one English record containing title, summary, challenge,
  solution, outcome, and SEO fields.
- `project_media`: persistent storage key, MIME type, byte size, bilingual alternative text and
  captions, attribution, ordering, and archive state.

Development status is one of `planning`, `in-development`, `completed`, or `on-hold`.
Publication status is independent: `draft`, `published`, or `archived`.

## API contract

| Method and route | Access | Outcome |
| --- | --- | --- |
| `GET /projects?locale=ar|en` | Public | List published projects in one locale. |
| `GET /projects/:slug?locale=ar|en` | Public | Read one published localized case study. |
| `GET /staff/projects` | Content roles | List drafts, published, and archived projects. |
| `POST /staff/projects` | Content roles | Create a bilingual draft. |
| `GET /staff/projects/:id` | Content roles | Preview/manage one project. |
| `PUT /staff/projects/:id` | Content roles | Replace editable metadata and translations. |
| `POST /staff/projects/:id/publish` | Content roles | Publish only after completeness checks. |
| `POST /staff/projects/:id/unpublish` | Content roles | Return a published project to draft. |
| `POST /staff/projects/:id/archive` | Content roles | Archive without permanent deletion. |
| `POST /staff/projects/:id/restore` | Content roles | Restore an archive as a draft. |
| `POST /staff/projects/:id/media` | Content roles | Upload one JPEG, PNG, or WebP up to 3 MiB. |
| `PUT /staff/projects/:id/media-order` | Content roles | Reorder every active project image. |
| `POST /staff/projects/:id/media/:mediaId/archive` | Content roles | Hide media without deleting its stored file. |

Content roles are `platform-admin` and `marketing-manager`. Sales roles are denied by the API.
Every mutation records an immutable audit event.

## Publication checks

Publishing requires Arabic and English title, summary, challenge, solution, and outcome; at least
one active image; and non-empty Arabic and English alternative text for every active image.
Incomplete drafts remain editable and private. Public responses never expose the other locale or
internal publication fields.

## Media storage

The current adapter writes images below `UPLOADS_DIRECTORY/projects` and exposes them below
`PUBLIC_API_URL/media/projects`. Docker uses the persistent `project-media` volume. The adapter
boundary allows object storage to replace local disk for production without changing project
business rules.
