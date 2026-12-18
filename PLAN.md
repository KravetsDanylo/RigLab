# PLAN.md — Поетапний план реалізації RigLab

Позначай виконані кроки `[x]` після перевірки `typecheck` і тестів відповідного етапу, а по завершенню кожного етапу створюй атомарний коміт (Conventional Commits) і пуш у `origin main` (див. скіл `git-workflow`).

---

## Етап 0: Інфраструктура та каркас монорепо
- [x] Ініціалізувати Git (`main`), `.gitignore`, GitHub Actions CI (`.github/workflows/ci.yml`) та створити початковий коміт фундаменту.
- [x] Підключити віддалений репозиторій GitHub (`origin`) і залити початковий коміт.
- [x] Створити кореневий `package.json` з npm workspaces (`shared`, `server`, `client`) та скриптами (`dev`, `build`, `start`, `test`, `typecheck`, `db:migrate`, `db:seed`).
- [x] Створити `docker-compose.yml` для PostgreSQL 16 + `.env.example`.
- [x] Налаштувати пакет `shared/` (спільні TypeScript-типи категорій, ролей, статусів, `ProductSpecs`, API-контрактів).
- [x] Ініціалізувати `server/` (Express + TypeScript + `tsx` + Zod + `helmet` + `cors` + централізований `errorHandler` + `/api/health`).
- [x] Ініціалізувати `client/` (React 19 + Vite + TypeScript + Tailwind CSS v4 + React Router + Zustand + proxy `/api` → `localhost:4000`).
- [x] Перевірити `npm install`, запуск PostgreSQL через `docker compose up -d`, `npm run typecheck` і `/api/health`.

## Етап 1: База даних, локальні зображення та Seed-дані
- [x] Описати `server/prisma/schema.prisma` (8 таблиць: `User`, `Category`, `Product`, `Review`, `SavedBuild`, `SavedBuildItem`, `Order`, `OrderItem`, індекси).
- [x] Згенерувати та застосувати початкову міграцію Prisma до PostgreSQL.
- [x] Підготувати локальні студійні зображення комплектуючих у `client/public/images/` (по всіх 8 категоріях/лінійках, офлайн-стійкі).
- [x] Написати `server/prisma/seed.ts`: 8 категорій, ~72 реалістичні комплектуючі (AM4/AM5/LGA1700, DDR4/DDR5, ATX/mATX/Mini-ITX, різні габарити й TDP), 2 акаунти (`USER`, `ADMIN`), стартові відгуки, 2 збережені збірки та 5 демо-замовлень для графіків аналітики.
- [x] Перевірити ідемпотентність `npm run db:seed`.

## Етап 2: Алгоритмічне ядро та математична модель
- [x] Реалізувати `server/src/engines/powerCalculator.ts` (розрахунок $P_{\text{total}}$, $P_{\text{req}}$ із коефіцієнтом запасу 1.3 та % завантаження БЖ).
- [x] Реалізувати `server/src/engines/compatibilityEngine.ts` (усі 8 правил перевірки сумісності + допоміжна фільтрація сумісних кандидатів для слота).
- [x] Реалізувати `server/src/engines/balanceAnalyzer.ts` (індекс балансу CPU/GPU та виявлення bottleneck).
- [x] Реалізувати `server/src/engines/autoBuildEngine.ts` (нормалізація, лінійна згортка $S(c)$, профілі `GAMING`/`WORKSTATION`/`OFFICE`, оптимізація під бюджет і гарантія сумісності).
- [x] Написати повний набір unit-тестів Vitest у `server/src/tests/engines.test.ts` (всі 8 правил, крайні випадки, 3 сценарії автопідбору) і переконатися, що всі проходять.

## Етап 3: Backend REST API та інтеграційні тести
- [x] Реалізувати Auth (`/api/auth/register`, `/login`, `/me`) + middleware `requireAuth`, `optionalAuth`, `requireAdmin`.
- [x] Реалізувати каталог (`/api/categories`, `/api/products`, `/api/products/filters/:slug`, `/api/products/:id`, `/api/products/:id/reviews`).
- [x] Реалізувати конфігуратор та збережені збірки (`/api/configurator/validate`, `/compatible`, `/auto-build`, `/api/builds`).
- [x] Реалізувати замовлення (`/api/orders`, `/api/orders/my`, `/api/orders/:id`) із транзакційним списанням `stock` та підтримкою гостьового checkout.
- [x] Реалізувати адмін-ендпоінти (`/api/admin/products`, `/api/admin/orders`, `/api/admin/analytics`, `/api/admin/reports/sales.csv`) із поверненням `stock` при скасуванні.
- [x] Написати інтеграційні тести Supertest у `server/src/tests/api.test.ts` (auth, фільтри, конфігуратор, транзакційне замовлення, RBAC 401/403).

## Етап 4: Frontend — Дизайн-система, Каталог, Картка товару, Порівняння
- [x] Налаштувати дизайн-токени Tailwind, шрифти, світлу тему за замовчуванням + перемикач Dark Mode (`themeStore`).
- [x] Створити базові перевикористовувані компоненти: `Button`, `Card`, `Badge`, `Modal`, `Input`, `Select`, `Skeleton`, `ProductCard`, `PriceDisplay`, `SpecBadge`, `StatusBadge`, `EmptyState`.
- [x] Створити `MainLayout` (`Header` із навігацією, лічильниками кошика/порівняння/збірки, перемикачем теми та профілем; `Footer`).
- [x] Реалізувати Головну сторінку (`/`) із швидким переходом до Конфігуратора, Автопідбору, категорій та хітів продажу.
- [x] Реалізувати Каталог (`/catalog`) із пошуком, динамічними фільтрами, сортуванням і пагінацією.
- [x] Реалізувати Картку товару (`/product/:id`) з характеристиками, сумісними комплектуючими та відгуками.
- [x] Реалізувати Порівняння (`/compare`) до 4 товарів із підсвічуванням кращих показників і режимом «Лише відмінності».

## Етап 5: Frontend — Інтерактивний конфігуратор ПК
- [x] Реалізувати `configuratorStore` (збереження поточної збірки, синхронізація валідації з API).
- [x] Реалізувати сторінку `/configurator`: 8 слотів компонентів, модалка вибору з автофільтрацією сумісних (`ProductCard`), перемикач «Лише сумісні».
- [x] Додати панель статусу сумісності (помилки/попередження з порадами), індикатор потужності БЖ і індикатор балансу CPU/GPU.
- [x] Реалізувати модалку/майстер **«Автопідбір ПК під бюджет»** (вибір бюджету, сценарію, платформи → миттєве заповнення збірки з поясненням).
- [x] Додати дії: «Додати всю збірку в кошик», «Зберегти збірку», «Друк специфікації».

## Етап 6: Frontend — Кошик, Checkout, Профіль, Адмін-панель
- [x] Реалізувати Кошик (`/cart`) із перевіркою залишків, опцією «Збірка та тестування ПК (+1 500 ₴)» та підсумком.
- [x] Реалізувати Checkout (`/checkout`) для гостей і авторизованих клієнтів + екран підтвердження замовлення.
- [x] Реалізувати `/auth` (Вхід / Реєстрація) та Особистий кабінет (`/profile`: історія замовлень, збережені збірки).
- [x] Реалізувати Адмін-панель (`/admin`):
  - вкладка **Аналітика** (KPI-картки + графіки Recharts + критичні залишки + CSV/друк);
  - вкладка **Товари та склад** (CRUD + динамічні поля `specs` + швидке редагування ціни/залишку);
  - вкладка **Замовлення** (перегляд позицій + зміна статусів).

## Етап 6.5: UI-аудит та полірування інтерфейсу (unslop)
- [x] 1. Аудит і полірування спільного каркасу (`Header`, `Footer`, `ToastContainer`, базові компоненти в `components/ui/` та `components/common/`, токени в `styles/index.css`) та Головної (`/`).
- [x] 2. Полірування Конфігуратора ПК (`/configurator`) і його модулів (`SlotPickerModal`, `BuildAnalyticsSidebar`, `AutoBuildModal`, `SaveBuildModal`).
- [x] 3. Полірування Каталогу (`/catalog`), Картки товару (`/product/:id`) та Порівняння (`/compare`).
- [ ] 4. Полірування Кошика (`/cart`), Checkout (`/checkout`), Входу/Реєстрації (`/auth`) та Особистого кабінету (`/profile`).
- [ ] 5. Полірування Адмін-панелі (`/admin`: `AdminAnalyticsTab`, `AdminOrdersTab`, `AdminProductsTab`, `ProductFormModal`) + фінальна перевірка Light/Dark тем і адаптивності (360px / 768px / 1280px).

## Етап 7: Друковані звітні форми (`@media print`)
- [ ] Налаштувати глобальні print-стилі А4 (`client/src/styles/print.css`).
- [ ] Реалізувати `/print/build` — Специфікація конфігурації ПК.
- [ ] Реалізувати `/print/order/:id` — Товарний чек / Накладна замовлення.
- [ ] Реалізувати `/print/admin-report` — Звіт з реалізації та складських залишків.

## Етап 8: Фінальна верифікація та матеріали до захисту
- [ ] Прогнати `npm run typecheck`, `npm test`, `npm run build` та перевірити production-режим `npm start`.
- [ ] Перевірити ключові сценарії в браузері (Desktop + Mobile, Light + Dark, 3 друковані форми, консолі без помилок).
- [ ] Провести аудит безпеки (`security-audit` checklist).
- [ ] Оновити `docs/diagrams.md` за фактичним кодом та зберегти протокол/таблиці тестування в `docs/test-report.md` для розділу 3.4 записки.
