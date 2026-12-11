---
name: neon-database
description: Neon PostgreSQL with Drizzle — schema design, migrations, queries, app data (form submissions etc.), database security and per-environment branch isolation. Use for any database work.
---
# Neon database
- Neon stores application data only; editorial content belongs in Sanity.
- Drizzle schema in `src/db/schema.ts`; migrations via `drizzle-kit generate` / `migrate`, committed to git.
- Separate Neon branches/databases for dev, preview, production; never point dev at production.
- Parameterised queries only; least-privilege roles; connection string from env (`DATABASE_URL`).
- Validate inputs (zod) at API boundaries; rate-limit public write endpoints.
- Never migrate WordPress user/password data unless explicitly required and approved.
