---
name: git-workflow
description: >-
  Guides Git commit history management, Conventional Commits formatting, safe pushing
  to GitHub, secret/artifact checks, and GitHub Actions CI maintenance for PCForge.
  Use whenever committing completed tasks or stages, pushing to GitHub, or updating CI.
---

# PCForge Git & GitHub CI Workflow

## 1. Branch & Commit Cadence
- **Primary branch:** `main` (linear, clean, atomic commit history).
- **When to commit:**
  - After every completed logical subtask or finished `PLAN.md` stage (never accumulate unrelated stages into one giant commit).
  - Only commit after `npm run typecheck` and relevant `npm test` pass (once code workspaces exist).
- **Commit message format (Conventional Commits, concise English imperative):**
  - `feat(engines): implement compatibility rules and PSU power calculator`
  - `feat(api): add transactional checkout and stock reservation`
  - `feat(ui): build interactive PC configurator and auto-build modal`
  - `fix(api): restore product stock on order cancellation`
  - `test(engines): add unit tests for all 8 compatibility rules`
  - `docs: update Mermaid ER diagram and Section 3.4 test report`
  - `ci: configure PostgreSQL service and test workflow`
  - `chore: scaffold monorepo workspaces and docker-compose`

## 2. Pre-Commit Safety Checklist
Before running `git add` / `git commit`, always verify:
1. Run `git status` and inspect every untracked/modified file.
2. Confirm **no forbidden files** are staged:
   - `.env`, `.env.local`, `*.pem`, private keys, credentials.
   - `node_modules/`, `dist/`, `build/`, coverage artifacts, temp logs.
   - Root university PDFs (`/*.pdf` — excluded by `.gitignore`).
3. Stage explicit paths or verify `git diff --cached --stat` before committing.

## 3. Pushing to GitHub
1. Verify remote exists: `git remote -v`.
   - If `origin` is not configured yet, ask the user for their GitHub repository URL (`https://github.com/<user>/<repo>.git`) and set it via `git remote add origin <url>`.
2. Push to GitHub: `git push -u origin main` (requires network access outside sandbox when pushing).
3. Never use `git push --force`, `git reset --hard` on pushed commits, or `--no-verify` unless the user explicitly asks.

## 4. GitHub Actions CI (`.github/workflows/ci.yml`)
- Runs automatically on every push and PR to `main`.
- Provisions a PostgreSQL 16 service container and executes:
  1. `npm ci`
  2. `npm run typecheck`
  3. Prisma client generation + `prisma migrate deploy` + `npm run db:seed` (when Prisma schema/migrations exist)
  4. `npm test` (Vitest unit + Supertest API tests)
  5. `npm run build` (full production bundle verification)
- If you add a required environment variable or workspace build step, update `.github/workflows/ci.yml` and `.env.example` in the same commit.

## 5. Validation Steps
1. Run `git log -n 5 --oneline` to verify clean Conventional Commit history.
2. Run `git status` to verify a clean working tree after committing.
3. Confirm pushed commits pass GitHub Actions CI cleanly.
