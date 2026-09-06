# Architecture
Status: foundation implemented; business features planned.

## Agreed decisions
- One npm-workspace repository; independently deployable web and API applications.
- Next.js/React frontend, Express backend, JavaScript ES modules and JSX.
- PostgreSQL, stable Sequelize v6 and Umzug ES-module migrations.
- Feature-based organization; no database access from the frontend.
- REST under /api/v1; backend validation and permission enforcement.
- Compatible stable dependencies with exact versions and committed lockfile; Node 24 LTS.
- No Prisma, NestJS, TypeScript application source or microservices.

## Feature boundaries
Web routes compose feature components. Features own components, hooks and API calls.
API features own routes, controllers, services, repositories, models and request schemas.
Controllers handle HTTP; services enforce business rules; repositories access the database.
Cross-feature operations use a public service interface, not another repository.
Register model associations centrally as features arrive to avoid circular imports.
Introduce shared contracts when both applications need them. Avoid unused scaffolding.

## Planned relationships
- User has a role, invitations and revocable sessions.
- Project has translations and media; development status is separate from publication status.
- Inquiry optionally references a project/customer; has an owner and assignment history.
- Deal references inquiry/customer; has stage changes and follow-ups.
- Content has translations, SEO fields, assets and publication timestamps.
- Audit events record actor, action, record and timestamp; staff cannot rewrite history.
These are design boundaries, not implemented tables. Detail fields with each feature.
Assignment plus history and other related changes must use transactions.
Use database constraints and indexes; review query plans for reporting.
