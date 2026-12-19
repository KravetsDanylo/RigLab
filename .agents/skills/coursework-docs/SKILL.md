---
name: coursework-docs
description: >-
  Generates and synchronizes diagrams, block descriptions, test result tables, and
  technical artifacts for the RigLab coursework (Lviv Polytechnic, Department of ACS)
  in docs/. Use when updating Mermaid diagrams in docs/diagrams.md or compiling
  Section 3.4 test tables in docs/test-report.md.
---

# RigLab Coursework Documentation & Diagrams Workflow

All generated materials must stay 100% synchronized with the actual RigLab codebase (`SPEC.md`, `server/`, `client/`, `shared/`) and satisfy Lviv Polytechnic (Department of ACS) coursework requirements (`Вимоги до курсової роботи.pdf`, `Методичні вказівки до виконання курсової роботи.pdf`).

## 1. Required Diagrams in `docs/diagrams.md`
Keep these diagrams synchronized with the actual codebase (not stale plans). **Immediately below every diagram, include a concise Ukrainian textual description of each structural block/stage** (mandatory requirement for Sections 2.1–2.3, p. 13 of the guidelines):

1. **Діаграма інформаційних потоків / бізнес-процесів (DFD або BPMN — розділ 2.1):**
   - `flowchart LR` illustrating data flows between external entities (`Гість`, `Клієнт`, `Адміністратор`), core processes (Каталог, Конфігуратор/Автопідбір, Оформлення замовлення, Адміністрування та звіти), and data stores (`PostgreSQL`, `LocalStorage/Zustand`).
   - Optionally include a structured ICOM table (Input / Control / Output / Mechanism) for A-0 and A0 decomposition if an IDEF0 diagram will be redrawn in draw.io.
2. **Діаграма прецедентів (UML Use Case — розділ 2.1):**
   - `flowchart LR` with actors (`Гість`, `Клієнт`, `Адміністратор`) and actual implemented use cases.
3. **Діаграма послідовності (UML Sequence — розділ 2.1):**
   - `sequenceDiagram` for two key flows: (a) перевірка сумісності / автопідбір ПК, (b) транзакційне оформлення замовлення (`prisma.$transaction`).
4. **ER-діаграма бази даних (розділ 2.1):**
   - `erDiagram` with exact 8 tables, PK/FK, data types, and cardinalities from `server/prisma/schema.prisma`.
5. **Загальна блок-схема алгоритму роботи системи + алгоритм `AutoBuildEngine` (розділ 2.2 — обов’язкова вимога):**
   - `flowchart TD` showing end-to-end system flow (вхід → каталог/конфігуратор/автопідбір → валідація сумісності → кошик/checkout → адміністрування/звіти) plus a dedicated `flowchart TD` for `server/src/engines/autoBuildEngine.ts`.
6. **Структурна схема веб-інтерфейсу / навігації (розділ 2.3):**
   - `flowchart TD` with all implemented SPA pages and routes from `client/src/App.tsx` (**13 page components / 14 routes**: 10 interactive + 4 printable routes) and transitions between them.

## 2. Mermaid Syntax Safety
- Always quote node labels containing parentheses, slashes, brackets, quotes, or colons: `id["Перевірка сумісності (8 правил)"]`.
- Never use raw HTML tags (`<br>`, `<b>`) or literal `\n` line breaks inside Mermaid labels; use concise single-line phrasing so exports to SVG/PNG for Word render cleanly across all Mermaid viewers.
- Use only widely supported Mermaid diagram types: `erDiagram`, `flowchart TD`, `flowchart LR`, `sequenceDiagram`.

## 3. Section 3.4 Testing Tables (`docs/test-report.md`)
Compile **only real measured data** obtained by running the actual test suite and server (never fabricate numbers):
- **Функціональне тестування** (explicitly covering методичні категорії: *функціональна придатність, точність, здатність до взаємодії, відповідність стандартам та правилам, захищеність*): table with columns `ID`, `Модуль / Сценарій`, `Вхідні дані`, `Очікуваний результат`, `Фактичний результат`, `Статус / Метод (Vitest / Supertest / Браузер)`.
- **Нефункціональне тестування** (explicitly covering методичні категорії: *надійність, продуктивність, зручність, масштабованість, тестування установки, конфігураційне*):
  - measured API response times (ms) for key non-mutating endpoints (`GET /api/products`, `POST /api/configurator/validate`, `POST /api/configurator/auto-build`, `GET /api/admin/analytics`; mutating endpoints like `POST /api/orders` should only be benchmarked with clean DB rollback/restore so seed stock stays intact);
  - responsive viewport checks (`360px`, `768px`, `1280px`) and Light/Dark theme checks;
  - security audit checklist (`401`/`403` on `/api/admin/*`, Zod `400`, bcrypt hashing, transactional stock rollback on cancel, CSV formula escaping, `helmet`/CORS);
  - installation, build & CI verification (`docker compose up -d`, `npm install`, `npm run db:migrate`, `npm run db:seed`, `npm run build`, `npm start`, `.github/workflows/ci.yml`).
- **Перелік звітних форм (для п. 2.3 і Додатків):** exact routes (`/print/build`, `/print/build/:id`, `/print/order/:id`, `/print/admin-report`), access rules, and printed content of all 3 `@media print` reports + CSV export.
- **Матриця перевикористання компонент (для п. 2.3):** verified table of all 6 shared components (`ProductCard`, `PriceDisplay`, `SpecBadge`, `StatusBadge`, `Modal`, `EmptyState`) with exact file paths where each component is imported (must prove ≥ 3 usages).

## 4. Validation Steps
1. Cross-check every table, column, and relation in `erDiagram` against `server/prisma/schema.prisma`.
2. Cross-check every API endpoint in `sequenceDiagram` against `server/src/routes/`.
3. Cross-check all 13 pages / 14 routes in the UI map against `client/src/App.tsx`.
4. Verify all Ukrainian terminology matches the official topic title (№ 123): «Веб-орієнтована інформаційна система для вибору та реалізації комплектуючих комп’ютерної техніки».
