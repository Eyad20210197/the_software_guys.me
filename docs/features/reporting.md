# Reporting and measurement contract

## Outcome

Staff can reconcile visitor, inquiry, follow-up, pipeline, and deal outcomes for a selected date
range without gaining access to records outside their role or ownership scope.

## Measurement and privacy

- Public capture accepts only `page_view`, `inquiry_started`, and `project_view` events.
- Stored events contain the locale, normalized site path, referrer hostname, approved UTM values,
  an HMAC-style one-way visitor identifier hash, and occurrence time. Names, email addresses,
  full referrer URLs, IP addresses, request bodies, and user-agent strings are not stored.
- The browser identifier is session-scoped. It is not used for advertising or cross-site tracking.
- Event rows are retained for 395 days. Expired rows are pruned at most once per process day when
  capture is active. Inquiry and sales records follow their business-record lifecycle instead.
- Inquiry submissions are counted from authoritative inquiry rows, not client events. Deal outcomes
  are counted from current deal stages. Response time is submission to `first_responded_at`.

## API

- `POST /api/v1/analytics/events` captures an allow-listed public event and returns `202`.
- `GET /api/v1/staff/reports/summary?from=YYYY-MM-DD&to=YYYY-MM-DD` returns scoped aggregates.
- `GET /api/v1/staff/reports/export.csv?from=...&to=...` returns the same authorized aggregates as CSV.
- Date ranges are inclusive calendar dates, default to the last 30 days, and cannot exceed 366 days.

## Permissions

- Platform administrators: visitor, source, response/follow-up, pipeline, and deal outcomes globally.
- Marketing managers: aggregate visitor funnel, inquiry sources, and conversion totals only. No
  owners, contacts, response activity, deal values, or raw events.
- Sales managers: aggregate visitor context and all sales reporting for the sales department.
- Sales employees: only inquiry, response/follow-up, pipeline, and outcomes owned by their user ID;
  no visitor analytics and no cross-owner filter.

CSV contains aggregate rows only. Raw event and private record export is intentionally unavailable.

## Accessibility and locale

The report workspace is keyboard-operable, responsive, bilingual, uses text labels in addition to
color, announces errors, and presents zero-value metrics for sparse ranges rather than inventing data.

