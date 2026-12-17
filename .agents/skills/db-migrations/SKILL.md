---
name: db-migrations
description: >-
  Procedure for evolving the PostgreSQL schema via Prisma ORM, syncing shared TypeScript
  and Zod spec validators, maintaining idempotent seed data with realistic PC hardware
  components, and verifying migrations with Docker Compose. Use when modifying schema.prisma or seed.ts.
---

# PCForge Database & Migrations Workflow

## 1. Prerequisites
Verify the local PostgreSQL container is running before any Prisma command:
```powershell
docker compose up -d
docker compose ps
```

## 2. Schema Evolution Steps
1. Edit `server/prisma/schema.prisma`:
   - Keep relational integrity (foreign keys, explicit `onDelete` rules).
   - Maintain indexes on frequent filter/join columns (`categoryId`, `price`, `brand`, `status`, `userId`).
   - Store category-specific hardware attributes in `Product.specs` (`Json` → PostgreSQL `JSONB`).
2. Keep `shared/src/` spec interfaces and `server/src/validators/specs.ts` Zod schemas strictly synchronized with any changes to `Product.specs` keys.
3. Generate and apply a named migration:
   ```powershell
   npm --workspace=server exec prisma -- migrate dev --name <descriptive_migration_name>
   ```
4. Regenerate Prisma Client if not auto-triggered:
   ```powershell
   npm --workspace=server exec prisma -- generate
   ```

## 3. Seed Data Discipline (`server/prisma/seed.ts`)
- Make `seed.ts` **idempotent** (use `upsert` by unique `slug`, `sku`, `email`, `orderNumber`) so running `npm run db:seed` multiple times never creates duplicates.
- Ensure the catalog includes realistic, diverse components across all 8 categories (`cpu`, `motherboard`, `gpu`, `ram`, `storage`, `psu`, `case`, `cooler`):
  - Multiple sockets (`AM4`, `AM5`, `LGA1700`) and memory types (`DDR4`, `DDR5`) to exercise compatibility rules.
  - Varied GPU lengths, cooler heights, form factors (`ATX`, `mATX`, `Mini-ITX`), and PSU wattages (`550W`–`1000W`).
  - Both budget/office CPUs with `hasIntegratedGpu: true` and gaming/workstation CPUs so all 3 auto-build scenarios (`GAMING`, `WORKSTATION`, `OFFICE`) produce valid builds across `20 000–120 000 ₴`.
- Reference only local images under `/images/...` that actually exist in `client/public/images/`.

## 4. Validation Steps
1. Run `npm run db:seed` twice consecutively and verify zero errors and identical row counts.
2. Run `npm run typecheck` and `npm test`.
3. Update the ER diagram in `docs/diagrams.md` if tables or relations changed.
