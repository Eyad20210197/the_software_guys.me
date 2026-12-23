# Sales workspace feature contract

Status: implemented; interactive content-linked browser acceptance remains.

## User outcome

Sales managers can triage and assign submitted inquiries, while sales employees can work only on
records assigned to them. The team can preserve customer context, notes, follow-ups, deals, and
deal-stage history without rewriting audit history.

## Scope and ownership

- The current organization has one sales department. A `sales-manager` therefore has department
  scope over all sales records; `platform-admin` has the same data scope.
- A `sales-employee` can list, read, and mutate only inquiries, customers, follow-ups, and deals
  whose current `owner_id` is their user ID.
- Managers and platform administrators can assign/reassign, archive, and restore. Employees cannot.
- Assignment, reassignment, deal-stage changes, and archive/restore happen transactionally and
  append an audit event.

## Data contract

- `customers`: normalized contact identity, locale, current owner, originating inquiry, and archive
  timestamp.
- Inquiry sales fields: current owner, intake status, linked customer, and first-response timestamp.
- `inquiry_assignments`: immutable previous/new assignee history and assigning actor.
- `inquiry_notes`: inquiry activity notes with immutable author attribution.
- `follow_ups`: owned scheduled actions with pending/completed/cancelled lifecycle.
- `deals`: inquiry/customer opportunity, amount/currency, current stage, owner, and archive state.
- `deal_stage_history`: immutable stage transitions and acting user.

## API contract

All routes below require a staff session and are prefixed with `/api/v1/staff/sales`.

| Method and route                            | Access        | Outcome                            |
| ------------------------------------------- | ------------- | ---------------------------------- |
| `GET /users`                                | Admin/manager | Active sales assignees             |
| `POST /leads`                               | Sales roles   | Add a single customer or lead (employees auto-assign to self) |
| `POST /leads/bulk`                          | Admin/manager | Bulk import customers/leads (up to 500, optional single or round-robin assignment) |
| `POST /inquiries/bulk-assign`               | Admin/manager | Transactional bulk assignment      |
| `GET /inquiries`                            | Sales roles   | Filtered, paginated scoped customers & leads list |
| `GET /inquiries/:id`                        | Scoped        | Customer/lead/activity detail      |
| `PATCH /inquiries/:id`                      | Scoped        | Update contact details, type, or optional project needs |
| `POST /inquiries/:id/assign`                | Admin/manager | Transactional assign/reassign      |
| `POST /inquiries/:id/notes`                 | Scoped        | Add an attributed timeline note    |
| `POST /inquiries/:id/follow-ups`            | Scoped        | Schedule a follow-up               |
| `POST /inquiries/:id/deals`                 | Scoped        | Create the inquiry deal            |
| `POST /inquiries/:id/archive` or `/restore` | Admin/manager | Lifecycle change                   |
| `GET /customers`                            | Sales roles   | Scoped customer list               |
| `POST /customers/:id/archive` or `/restore` | Admin/manager | Customer lifecycle change          |
| `GET /follow-ups`                           | Sales roles   | Scoped follow-up queue             |
| `PATCH /follow-ups/:id/status`              | Scoped        | Complete/cancel/reopen follow-up   |
| `GET /deals`                                | Sales roles   | Scoped pipeline                    |
| `PATCH /deals/:id/stage`                    | Scoped        | Transactional stage change/history |
| `POST /deals/:id/archive` or `/restore`     | Admin/manager | Deal lifecycle change              |

Inbox filters are `page`, `pageSize`, `status`, `ownerId`, `search`, and `archived`. Follow-up and
deal lists accept their corresponding lifecycle filters. Responses contain pagination metadata and
never disclose inaccessible totals.

## Acceptance checks

- A manager can assign a submitted inquiry, which creates or links its customer and records both
  assignment history and an audit event in one transaction.
- The assigned employee can read the record, add a note, schedule/complete a follow-up, create a
  deal, and change its stage.
- A different employee cannot infer, read, or mutate that record; inaccessible IDs return `404`.
- Managers can filter the department inbox and archive/restore inquiries and deals.
- List queries use ownership/lifecycle indexes and their PostgreSQL query plans are recorded.
- The dashboard provides bilingual inbox, detail/activity, follow-up queue, and pipeline states.
