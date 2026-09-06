# Identity feature contract

Status: implemented in application code; live PostgreSQL migration verification remains required.

## User outcome

An explicitly bootstrapped administrator can invite staff. Invited staff can create a password,
sign in, use a role-aware Arabic or English workspace, and sign out. Administrators can activate or
deactivate accounts; deactivation immediately revokes all of that user's sessions.

There is no public registration, demo account, seeded user, password-return endpoint, or browser
storage token.

## Data contract

- `users`: normalized email, display name, scrypt password hash, role, active status, last sign-in,
  and timestamps.
- `invitations`: invited identity/role, SHA-256 token hash, inviter, expiry, acceptance/revocation,
  and timestamps. The raw token is returned only at creation.
- `sessions`: user, SHA-256 opaque-token hash, expiry/revocation, last-seen time, and bounded request
  context. The raw token exists only in the HttpOnly cookie.
- `audit_events`: actor, action, entity, JSON metadata, bounded request context, and timestamp. A
  database trigger rejects updates and deletes.

## API contract

All routes are below `/api/v1`. Successful payloads use `{ "data": ... }`; failures use
`{ "error": { "code", "message", "issues?" } }`.

| Method and route | Access | Outcome |
| --- | --- | --- |
| `POST /auth/sign-in` | Public | Validate credentials and set an HttpOnly session cookie. |
| `POST /auth/invitations/:token/accept` | Invitation holder | Create the account once and set a session cookie. |
| `GET /auth/session` | Signed-in staff | Return explicitly selected public user fields. |
| `POST /auth/sign-out` | Public/idempotent | Revoke a matching session when present and clear the cookie. |
| `POST /staff/invitations` | Platform admin | Create an expiring invitation and return its one-time raw token. |
| `GET /staff/users` | Platform admin | List public user fields. |
| `PATCH /staff/users/:userId/status` | Platform admin | Activate/deactivate; reject deactivating the final admin. |
| `GET /staff/audit-events` | Platform admin | Return the 50 newest immutable audit events. |

Mutation requests with a browser `Origin` header must exactly match `WEB_ORIGIN`. Session cookies
are HttpOnly, SameSite=Lax, path-limited to `/api/v1`, and Secure in production. API permission
checks remain authoritative regardless of which navigation the web application displays.

## First administrator

Run migrations, then provide `FIRST_ADMIN_EMAIL`, `FIRST_ADMIN_DISPLAY_NAME`, and a 12+ character
`FIRST_ADMIN_PASSWORD` only for this command:

```sh
npm run identity:bootstrap-admin
```

The command refuses to run if an administrator already exists. Remove the password environment
value immediately afterward; all later staff accounts use invitations.

## Verification still requiring infrastructure

- Run migration up/down against PostgreSQL and confirm the append-only trigger rejects mutation.
- Exercise browser cookie behavior through the production HTTPS web/API origins.
- Verify Docker images and the production reverse proxy.
