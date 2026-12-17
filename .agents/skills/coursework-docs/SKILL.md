---
name: coursework-docs
description: >-
  Generates and synchronizes diagrams, test result tables, and technical documentation
  for the Lviv Polytechnic (Department of ACS) coursework explanatory note in docs/.
  Use when updating Mermaid diagrams, compiling Section 3.4 test tables, or preparing defense materials.
---

# PCForge Coursework Documentation & Diagrams Workflow

All generated materials must align strictly with the structure required by `Вимоги до курсової роботи.pdf` and `Методичні вказівки до виконання курсової роботи.pdf` (НУ «Львівська політехніка», кафедра АСУ).

## 1. Required Diagrams in `docs/diagrams.md`
Keep these diagrams synchronized with the actual codebase (not stale plans):
1. **ER-діаграма бази даних** (`erDiagram` — розділ 2.1): exact tables, PK/FK, cardinalities from `server/prisma/schema.prisma`.
2. **Діаграма прецедентів (UML Use Case)** (`flowchart LR` — розділ 2.1): actors (`Гість`, `Клієнт`, `Адміністратор`) and real system features.
3. **Діаграма послідовності (UML Sequence)** (`sequenceDiagram` — розділ 2.1): key flows — (а) перевірка сумісності / автопідбір ПК, (б) транзакційне оформлення замовлення.
4. **Загальна блок-схема алгоритму роботи системи** (`flowchart TD` — обов’язкова вимога розділу 2.2!) + деталізована блок-схема алгоритму автопідбору (`AutoBuildEngine`).
5. **Структурна схема веб-інтерфейсу / навігації** (`flowchart TD` — розділ 2.3): всі 11 маршрутів SPA та переходи між ними.

## 2. Mermaid Syntax Safety
- Always quote node labels containing parentheses, slashes, brackets, or colons: `id["Перевірка сумісності (8 правил)"]`.
- Never use raw HTML tags inside Mermaid node labels.
- Use only supported types: `erDiagram`, `flowchart TD`, `flowchart LR`, `sequenceDiagram`.

## 3. Section 3.4 Testing Tables (`docs/test-report.md`)
After Stage 8 verification, compile real measured data (never fabricated numbers):
- **Функціональне тестування:** table with `ID`, `Модуль / Сценарій`, `Вхідні дані`, `Очікуваний результат`, `Фактичний результат`, `Статус (Vitest/Supertest/Браузер)`.
- **Нефункціональне тестування:** measured API response times (ms), responsive viewport checks (`360px`/`768px`/`1280px`), security checks (`401`/`403`/Zod `400`/stock transaction integrity), installation check (`docker compose up -d` + `npm run build` + `npm start`).
- **Перелік звітних форм (для п. 2.3 і Додатків):** exact route and description of all 3 printable reports.

## 4. Validation Steps
1. Cross-check every table/field in `erDiagram` against `server/prisma/schema.prisma`.
2. Cross-check API routes in `sequenceDiagram` against `server/src/routes/`.
3. Verify all Ukrainian terminology matches the official topic title: «Веб-орієнтована інформаційна система для вибору та реалізації комплектуючих комп’ютерної техніки».
