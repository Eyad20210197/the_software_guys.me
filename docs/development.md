# Local development and integration testing

## Full Docker stack

The local Compose stack runs PostgreSQL 17, the one-shot migration runner, the Express API, and the
production-built Next.js application. It is a production-like integration environment, not a
hot-reload environment. All published ports bind to `127.0.0.1` and are not exposed to the LAN.

The checked-in defaults are deliberately local-only. Never reuse the database password in staging
or production.

```powershell
Copy-Item .env.docker.example .env.docker
docker compose --env-file .env.docker up --build -d
docker compose --env-file .env.docker ps
```

Default endpoints:

- Web: http://localhost:3001 (redirects to Arabic)
- English staff sign-in: http://localhost:3001/en/staff/sign-in
- Arabic staff sign-in: http://localhost:3001/ar/staff/sign-in
- API health: http://localhost:4000/api/v1/health
- API/database readiness: http://localhost:4000/api/v1/ready
- PostgreSQL: `localhost:5432`

Port 3001 is used because port 3000 may already be occupied by the normal Next.js development
server. Edit `WEB_PORT` in `.env.docker` if needed; Compose automatically keeps `WEB_ORIGIN` in
sync. Rebuild the web image after changing `API_PORT`, because its public API URL is embedded during
the Next.js build.

## Create the first administrator

Choose real local test values. PowerShell passes them to one temporary container; they are not
stored in `.env.docker` or the image.

```powershell
$env:FIRST_ADMIN_EMAIL="you@example.com"
$env:FIRST_ADMIN_DISPLAY_NAME="Your Name"
$env:FIRST_ADMIN_PASSWORD="choose-a-long-local-password"

docker compose --env-file .env.docker run --rm `
  -e FIRST_ADMIN_EMAIL `
  -e FIRST_ADMIN_DISPLAY_NAME `
  -e FIRST_ADMIN_PASSWORD `
  api node apps/api/src/features/identity/bootstrap-admin.js

Remove-Item Env:FIRST_ADMIN_EMAIL
Remove-Item Env:FIRST_ADMIN_DISPLAY_NAME
Remove-Item Env:FIRST_ADMIN_PASSWORD
```

The command refuses to create a second platform administrator. Further users are created with the
invitation workflow in the staff workspace.

## Daily commands

```powershell
# Follow application logs
docker compose --env-file .env.docker logs -f api web

# Rebuild after source changes
docker compose --env-file .env.docker up --build -d

# Stop containers while preserving PostgreSQL data
docker compose --env-file .env.docker down

# Start again using existing images and data
docker compose --env-file .env.docker up -d
```

To remove the stack **and permanently delete the local PostgreSQL volume**, use
`docker compose --env-file .env.docker down -v`. This cannot be recovered unless the local database
was backed up.

## Hot-reload workflow

For day-to-day coding, keep only PostgreSQL in Docker and run Node processes on the host:

```powershell
docker compose --env-file .env.docker up -d postgres
Copy-Item apps/api/.env.example apps/api/.env
```

Set `DATABASE_URL=postgres://softwareguys:softwareguys-dev@localhost:5432/softwareguys` in
`apps/api/.env`, then run:

```powershell
npm run db:migrate
npm run dev:api
```

In a second terminal run `npm run dev`. The host development server normally uses port 3000, so
ensure `WEB_ORIGIN=http://localhost:3000` in `apps/api/.env`.
