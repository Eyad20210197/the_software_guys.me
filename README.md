# The Software Guys

Bilingual portfolio and sales platform with the foundation, staff identity, project publishing,
project inquiry, scoped sales workspace, and marketing content-management phases implemented.

## Run locally

Node 24.15+ within Node 24 LTS; npm 11.
Run npm ci, then npm run dev for the frontend at http://localhost:3000.
Copy apps/api/.env.example to apps/api/.env and provide a real PostgreSQL connection.
Copy apps/web/.env.example to apps/web/.env.local when the API is not at http://localhost:4000.
Run npm run dev:api in a second terminal. API: http://localhost:4000/api/v1/health.
Readiness endpoint: /api/v1/ready. No demo credentials, projects, products, testimonials, or client
records are created; the migration promotes only the already approved bilingual website copy.

## Checks

- npm run lint
- npm test (injected database check; not live PostgreSQL)
- npm run build
- npm run db:migrate (requires PostgreSQL)
- npm run db:migrate:down (reverts the latest migration; use deliberately)
