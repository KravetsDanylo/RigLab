---
name: backend-api
description: >-
  Standard procedure for adding or updating Express REST API endpoints in server/,
  including Zod validation, layered controller-service structure, Prisma transactions,
  RBAC security middleware, and Supertest integration tests. Use whenever modifying backend routes or services.
---

# PCForge Backend REST API Procedure

## 1. Strict Layering Order
Implement every new API capability in this exact order:
1. **Shared contract (`shared/src/`):** Define or update request/response DTO types if consumed by `client/`.
2. **Validation (`server/src/validators/`):** Create Zod schemas for `body`, `query`, and `params`. All user-facing validation messages must be in Ukrainian.
3. **Business logic (`server/src/services/`):** Put Prisma queries, stock checks, and business rules here. Call pure functions from `server/src/engines/` for compatibility, PSU calculation, auto-build, and CPU/GPU balance.
4. **Controller (`server/src/controllers/`):** Parse validated inputs, invoke service, return standard JSON envelope, forward errors via `next(err)` (or Express async error handling).
5. **Route (`server/src/routes/`):** Wire path, auth/RBAC middleware (`requireAuth`, `optionalAuth`, `requireAdmin`), `validate(schema)`, and controller. Never write Prisma queries in `routes/` or `controllers/`.

## 2. Standard API Response Envelope
- **Success:**
  ```json
  { "data": {}, "meta": { "total": 72, "page": 1, "limit": 12, "totalPages": 6 } }
  ```
- **Error (via `AppError` + centralized `errorHandler`):**
  ```json
  { "error": { "code": "INSUFFICIENT_STOCK", "message": "Недостатньо товару на складі", "details": {} } }
  ```

## 3. Security & Integrity Checklist
- Protect every `/api/admin/*` route with `requireAuth` + `requireAdmin`.
- Use `optionalAuth` for guest-capable endpoints (`POST /api/orders`).
- Wrap stock-mutating operations (creating an order, cancelling an order) in `prisma.$transaction(...)` and re-check `stock >= quantity` inside the transaction.
- Never return `passwordHash` in any API payload (always use explicit Prisma `select` on `User`).
- For CSV exports (`/api/admin/reports/sales.csv`), prepend UTF-8 BOM (`\uFEFF`) and escape double quotes so Ukrainian text opens cleanly in Excel.

## 4. Validation Steps
1. Run `npm run typecheck`.
2. Add or update integration test cases in `server/src/tests/api.test.ts` covering happy path, Zod 400 error, and 401/403 RBAC where applicable.
3. Run `npm test` and confirm all tests pass.
