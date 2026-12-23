# Production deployment runbook

Target: Next.js on Vercel, Express API and PostgreSQL on a VPS through Coolify, and ImageKit for
project media. Production domains are `https://thesoftwareguys.tech` and
`https://api.thesoftwareguys.tech`.

## 1. ImageKit

1. Create an ImageKit account / project and open **Developer options > API keys**.
2. Copy the `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, and `IMAGEKIT_URL_ENDPOINT`; never expose the private key to Vercel or any `NEXT_PUBLIC_*` variable.
3. In Coolify set `STORAGE_PROVIDER=imagekit`, the secrets `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT`, and optionally
   `IMAGEKIT_FOLDER=softwareguys/projects`.
4. Staff upload from **Dashboard > Projects > Edit project > Media**. Choose JPEG, PNG, or WebP
   up to 3 MiB and provide Arabic/English alternative text. The browser sends the file to the API;
   the API uploads it securely to ImageKit. Public pages use ImageKit CDN delivery with automatic format and quality optimization.

Existing local-storage keys are not ImageKit asset IDs. Before enabling ImageKit against an
existing database, re-upload those project images through the dashboard and archive the old media
entries, or run a reviewed one-time migration. Keep the local uploads volume until every published
project has been visually verified on its ImageKit URL.

The production Compose file mounts this volume at `/app/apps/api/uploads` and initializes its
ownership before the API starts. This protects local uploads during the migration window, but it
does not make old local records appear on ImageKit automatically: each old image still needs to
be re-uploaded and its old media record archived.

## 2. Coolify API (Supabase Managed Database)

Use a Docker Compose resource from this repository with `compose.production.yaml`. The stack connects
directly to Supabase-managed PostgreSQL, runs migrations before the API starts, waits for readiness,
and uses the API Docker health check for routing. There is no local PostgreSQL container running on the VPS.

Set every value from `.env.production.example` in Coolify, including the secret `DATABASE_URL` pointing
to your Supabase PostgreSQL instance. Assign the API service domain `https://api.thesoftwareguys.tech`,
internal port `4000`, and enable HTTPS. Set the DNS A/AAAA record to the VPS as instructed by Coolify.

`TRUST_PROXY_HOPS=1` is required for the normal single Coolify proxy hop so inquiry rate limits and
privacy hashes receive the visitor address. If another CDN/proxy is added, measure the trusted hop
chain before changing it; never configure unrestricted proxy trust.

### Web Push notifications (VAPID)

Push notifications for `platform-admin`, `sales-manager`, and `sales-employee` run natively over
Web Push (VAPID) with zero third-party SaaS fees. Generate one permanent key pair locally:

```sh
npx web-push generate-vapid-keys
```

Set these values in Coolify (never put `VAPID_PRIVATE_KEY` in Vercel or any `NEXT_PUBLIC_*` var):

```text
VAPID_PUBLIC_KEY=<generated public key>
VAPID_PRIVATE_KEY=<generated private key>
VAPID_SUBJECT=mailto:ops@thesoftwareguys.tech
FOLLOW_UP_REMINDER_INTERVAL_SECONDS=60
FOLLOW_UP_REMINDER_LEAD_MINUTES=15
```

Keep the VAPID key pair stable once live — rotating it invalidates existing browser subscriptions.
On iPhone/iPad (iOS 16.4+), staff must tap **Share -> Add to Home Screen** and open **TSG Staff**
from the Home Screen icon before enabling alerts.

Bootstrap the first administrator once from the API container:

```sh
npm run identity:bootstrap-admin --workspace @softwareguys/api
```

Verify:

```sh
curl --fail https://api.thesoftwareguys.tech/api/v1/health
curl --fail https://api.thesoftwareguys.tech/api/v1/ready
```

## 3. Vercel web application

Import the repository as a Vercel project and select `apps/web` as the Root Directory. Use the
detected Next.js settings. Set these for Production and redeploy after any change:

```text
NEXT_PUBLIC_API_URL=https://api.thesoftwareguys.tech
API_INTERNAL_URL=https://api.thesoftwareguys.tech
NEXT_PUBLIC_SITE_URL=https://thesoftwareguys.tech
```

Attach `thesoftwareguys.tech` and redirect `www.thesoftwareguys.tech` to it. The API CORS origin must
match the canonical Vercel origin exactly. Production cookies are Secure, HttpOnly, SameSite=Lax,
and work between these same-site HTTPS subdomains. Preview deployments need a deliberately
allow-listed staging API/origin; never weaken production CORS for arbitrary preview URLs.

## 4. Release order

1. Back up PostgreSQL and confirm the latest backup can be downloaded off the VPS.
2. Deploy the Coolify Compose resource; confirm the migration job completed and `/ready` is 200.
3. Deploy Vercel with the production variables.
4. Sign in, upload a non-public verification image, preview both locales, then archive it.
5. Submit representative English and Arabic inquiries, assign one, complete a follow-up, and verify
   report reconciliation. Remove only clearly identified verification business rows afterward.
6. Check sitemap, robots, canonical/language metadata, ImageKit CDN images, keyboard navigation,
   mobile layouts, and browser console/network errors.

## 5. Backup, restore, and rollback

- Schedule encrypted daily PostgreSQL backups in Coolify and copy them off-server. Retain at least
  one weekly and one monthly restore point according to the business retention decision.
- ImageKit is off-server media storage; retain asset identifiers in PostgreSQL backups.
- Rehearse restore into an isolated PostgreSQL service before launch. Record duration and row-count
  reconciliation without connecting the restored database to production traffic.
- Application rollback: redeploy the previous immutable Git commit/image. Database rollback is a
  separate reviewed operation; only run `npm run db:migrate:down` when the migration's down path is
  confirmed safe and the application version is compatible.

Configure Coolify notifications for unhealthy/restarted API or PostgreSQL resources and disk usage.
Forward container stdout to the selected log destination. API access logs are structured JSON and
contain request ID, method, path without query parameters, status, and duration only; they omit
cookies, authorization, bodies, contact data, IP addresses, and URL query values. Alert on sustained
5xx responses, readiness failure, database backup failure, and abnormal inquiry rejection rates.

## 6. Launch gates

- API and web production builds pass, containers are non-root, and health checks are green.
- HTTPS, exact CORS, cookie sign-in/sign-out, proxy IP behavior, and CSRF rejection are verified.
- No secrets appear in Git, Vercel client variables, images, logs, or browser bundles.
- ImageKit upload/preview/public delivery works for JPEG, PNG, and WebP; invalid and over-3-MiB
  files fail safely.
- Arabic is reviewed as Egyptian Arabic with the approved youthful tone; existing approved Arabic
  is unchanged. Empty/unpublished material remains private.
- Dependency/security audit findings have an explicit reachability and remediation decision.
- Accessibility, responsive-device, performance, backup, restore, alerting, and incident contacts
  have recorded evidence in `docs/verification.md`.
