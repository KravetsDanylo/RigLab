---
name: feature-verify
description: >-
  End-to-end verification checklist for PCForge features and completed PLAN.md stages.
  Runs typecheck, Vitest/Supertest tests, production build, security checks, and browser UI
  verification. Use after completing any feature or stage before marking it done in PLAN.md.
---

# PCForge Feature Verification Checklist

Run through these checks in order before marking a task `[x]` in `PLAN.md`.

## 1. Static & Automated Checks
1. Ensure PostgreSQL is up: `docker compose ps`.
2. TypeScript check across all workspaces:
   ```powershell
   npm run typecheck
   ```
3. Unit and API integration tests:
   ```powershell
   npm test
   ```
4. Production build check (must succeed cleanly with zero broken imports):
   ```powershell
   npm run build
   ```

## 2. Security & Domain Sanity Check (When Backend/Auth Changed)
- Verify protected `/api/admin/*` endpoints reject unauthenticated requests (`401`) and `USER` tokens (`403`).
- Verify invalid payloads return `400` with Ukrainian Zod validation details.
- Verify no secrets or `.env` files are staged in `git status`.
- Verify stock cannot drop below `0` on checkout and restores on order cancellation.

## 3. Live UI Verification (When Frontend Changed)
Verify the affected pages in the running app:
1. **Console & Network:** zero uncaught JS exceptions, zero failed `4xx`/`5xx` requests on normal flows, zero broken `/images/...` assets.
2. **Localization:** all visible labels, statuses, and prices (`₴`) are in Ukrainian.
3. **Theme & Responsiveness:** check Light Mode, toggle Dark Mode, and inspect mobile width (`~375px`) for overflow.
4. **Print Templates (if touched):** verify clean A4 layout and `.no-print` hiding via print media emulation.

## 4. Progress Update
- Mark completed items `[x]` in `PLAN.md`.
- Note any discovered gaps or follow-ups immediately instead of leaving broken stubs.
