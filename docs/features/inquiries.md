# Project inquiry feature contract

Status: implemented.

## User outcome

Visitors can describe a prospective project in Arabic or English without creating an account,
recover an unfinished draft on the same device, review it, and submit it to the sales intake queue.

## Data contract

- `inquiry_wizard_definitions`: immutable version number, active/retired state, and bilingual JSON
  question/option definitions.
- `inquiry_drafts`: opaque recovery token hash, wizard version, locale, partial answers, optional
  published-project context, attribution, expiry, and submission timestamps.
- `inquiries`: normalized contact and request fields, original answers, consent, attribution,
  optional project/customer relationships, duplicate indicators, spam signals, review state, and
  lifecycle timestamps.

## API contract

| Method and route                  | Access                          | Outcome                                                                   |
| --------------------------------- | ------------------------------- | ------------------------------------------------------------------------- |
| `GET /inquiry-wizard?locale=ar    | en`                             | Public                                                                    | Read the active localized wizard definition. |
| `POST /inquiry-drafts`            | Public                          | Start a recoverable draft and receive its one-time opaque recovery token. |
| `GET /inquiry-drafts/:id`         | Draft token                     | Recover an unexpired draft.                                               |
| `PUT /inquiry-drafts/:id`         | Draft token                     | Save partial answers and source attribution.                              |
| `POST /inquiry-drafts/:id/submit` | Draft token                     | Validate and submit the inquiry exactly once.                             |
| `GET /staff/inquiries`            | Platform admin or sales manager | Read the newest intake records.                                           |

The draft token is sent in `X-Inquiry-Draft-Token` and stored only in the visitor browser. Public
responses never expose token hashes, IP hashes, internal duplicate links, or raw spam evidence.

## Validation and abuse controls

- Final submission requires name, valid phone number, project type, useful summary, timeline,
  preferred contact method, and explicit contact consent. Email is optional unless the visitor
  selects email as their preferred contact method. Budget is not collected on the form, and
  marketing consent remains optional.
- Selecting “other” requires a description. Conditional fields are validated by the API.
- Payload size is bounded globally and draft answers are bounded independently.
- More than five final submissions from the same privacy-preserving IP hash within one hour returns
  `429`; the visitor receives an explicit recoverable error.
- Honeypot completion and implausibly fast completion create visible `spam-review` signals rather
  than silently dropping the request.
- A recent inquiry with the same normalized phone number or email is retained and marked as a
  suspected duplicate.

## Acceptance checks

- Arabic and English representative paths submit successfully.
- Refresh restores the current step and saved answers from the API-backed draft.
- Draft tokens cannot read or modify another draft; expired and submitted drafts are rejected.
- Conditional, consent, rate-limit, honeypot, timing, and duplicate behavior have deterministic
  service or route tests.
- Project context is accepted only for a published project.
