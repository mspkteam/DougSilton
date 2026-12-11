---
name: infrastructure
description: GitHub repo and git workflow, GitHub Actions CI, Vercel projects and environments, env var management, deployment, backups, recovery and production DNS cutover. Use for any CI/CD, hosting or release work.
---
# Infrastructure
- Git: feature branches, small commits per verified batch; never commit source dumps, uploads, or `.env*`.
- CI (GitHub Actions): install (cached) → lint → typecheck → tests → build; visual/e2e on preview deploys.
- Vercel: preview per PR, production from main; env vars per environment (Sanity, Neon, revalidate secret).
- Backups: Sanity dataset export + Neon branch/snapshot before each migration run and before cutover.
- Cutover: freeze WP content → final sync → verify redirects/SEO → DNS switch → monitor → keep WP read-only fallback.
- Ask before any outward-facing action (push, deploy to prod, DNS change). Document in `docs/DEPLOYMENT_GUIDE.md`.
