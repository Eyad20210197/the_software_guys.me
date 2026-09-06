# Deployment preparation
Not deployed or launch-ready. Docker files need image builds and runtime verification.
Build context is repository root. Web Dockerfile: apps/web/Dockerfile (port 3000).
API Dockerfile: apps/api/Dockerfile (port 4000).
Domains: thesoftwareguys.tech and api.thesoftwareguys.tech; PostgreSQL stays private.
Inject secrets in Coolify. API health checks process health; ready checks PostgreSQL.
API startup requires valid configuration and a reachable database.

## Launch checklist
- Inspect actual VPS CPU/RAM/disk and other-project usage; set resource limits.
- Prefer building images outside the shared production VPS.
- Separate database/user; small initial connection pool.
- HTTPS, exact web origin, session/CSRF controls and tested proxy configuration.
- Run migrations once before new API instances; no automatic production schema sync.
- Persistent uploads; off-server file/database backups and isolated restore rehearsal.
- Verify graceful shutdown, logs, readiness and compatible image/schema rollback.
- Real bilingual content, responsive QA, SEO, access tests and inquiry handling.

Current foundation tests do not verify PostgreSQL migrations, Docker runtime,
server capacity or completed business workflows.
