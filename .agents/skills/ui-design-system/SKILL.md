---
name: ui-design-system
description: >-
  Guides creation and refactoring of PCForge frontend pages, reusable React components,
  Light/Dark Tailwind styling, responsive Flexbox/Grid layouts, and A4 @media print reports.
  Use this skill whenever building or updating UI components, pages, or print templates in client/.
---

# PCForge UI Design System & Component Workflow

## 1. Visual Language & Theme Rules
- **Default theme:** Light (`bg-slate-50`, cards `bg-white border-slate-200`, text `text-slate-900`, muted `text-slate-600`) so screenshots in the printed coursework document stay clean and legible.
- **Dark Mode toggle:** Use Tailwind `dark:` classes controlled by `class="dark"` on `<html>` (persisted in `localStorage` via `themeStore`). Dark surface palette: `dark:bg-slate-950`, cards `dark:bg-slate-900 dark:border-slate-800`, text `dark:text-slate-100`.
- **Brand accents:**
  - Primary tech accent: Indigo/Blue (`indigo-600` / `dark:indigo-500`) for CTAs, active tabs, and configurator highlights.
  - Semantic states: Emerald (compatible / in stock), Amber (warning / low stock `<= 3`), Rose/Red (incompatible / out of stock / error).
- **Typography & Localization:**
  - 100% Ukrainian UI copy (labels, buttons, validation errors, empty states, status badges).
  - Currency: always render prices through `<PriceDisplay />` (`Intl.NumberFormat('uk-UA')` + ` ₴`, tabular numbers `tabular-nums`).

## 2. Mandatory Component Reuse (Coursework Criterion: 3+ Places)
Before creating a new visual element, check and reuse existing primitives:
- `client/src/components/ui/`: `Button`, `Card`, `Badge`, `Modal`, `Input`, `Select`, `Skeleton`.
- `client/src/components/common/`:
  - `ProductCard` — reuse across Home, Catalog, ProductDetail (compatible items), Configurator picker modal, and Compare.
  - `PriceDisplay` — reuse anywhere a UAH amount is shown.
  - `SpecBadge` — reuse for key specs (`AM5`, `DDR5`, `650 Вт`, `12 ГБ`) across cards, configurator slots, and tables.
  - `StatusBadge` — reuse for stock status, order status, and compatibility verdict.
  - `EmptyState` — reuse for empty cart, empty catalog search, empty compare, and no saved builds.

## 3. Required States & Responsive Layout
Every data-driven page or panel MUST explicitly handle:
1. **Loading:** skeleton cards/rows matching layout height (no jarring shifts).
2. **Empty:** `<EmptyState />` with clear Ukrainian explanation and next action CTA.
3. **Error:** user-friendly Ukrainian alert with a «Спробувати ще раз» retry action.
4. **Responsive breakpoints:** Flexbox/Grid layouts verified at `360px` (mobile), `768px` (tablet), and `1280px+` (desktop) with zero horizontal overflow.

## 4. Printable Report Templates (`@media print`)
When building `/print/build`, `/print/order/:id`, or `/print/admin-report`:
1. Add `.no-print` to action toolbars («Друкувати / Зберегти PDF», «Назад»).
2. Force light background (`bg-white text-black`) inside `@media print` regardless of active Dark Mode.
3. Configure `@page { size: A4 portrait; margin: 12mm; }` and prevent row splits (`break-inside: avoid` on summary cards and table rows).

## 5. Validation Steps
1. Run `npm run typecheck` to confirm zero React/TS errors.
2. Verify both Light and Dark themes have readable contrast.
3. Confirm no hardcoded English user-facing strings or external broken image URLs remain.
