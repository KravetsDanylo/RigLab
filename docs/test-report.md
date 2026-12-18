# Протокол тестування та верифікації системи RigLab (для розділу 3.4 пояснювальної записки)

**Тема курсової роботи:** Веб-орієнтована інформаційна система для вибору та реалізації комплектуючих комп’ютерної техніки (**RigLab**).  
**Навчальний заклад:** НУ «Львівська політехніка», кафедра АСУ, спеціальність 122 «Комп’ютерні науки».  
**Дата фінальної верифікації:** 18.12.2026.

---

## 1. Середовище тестування та зведені результати автоматизованих перевірок

- **Платформа виконання:** Windows 11, Node.js 24+, npm workspaces (`shared`, `server`, `client`).
- **СУБД:** PostgreSQL 16 (Docker Compose контейнер `riglab-postgres`), Prisma ORM, 8 таблиць, 72 seed-товари у 8 категоріях із локальними зображеннями в `client/public/images/`.
- **Інструменти перевірки:** TypeScript (`strict: true`), Vitest 3.2.7, Supertest, Vite 6.4.6 production bundle, браузерне E2E-тестування (`http://localhost:4000`).

| Перевірка | Команда | Результат | Тривалість / Метрики |
| :--- | :--- | :---: | :--- |
| Статична типізація всіх workspace | `npm run typecheck` | **Пройдено** | 0 помилок (`shared`, `server`, `client`) |
| Unit-тести алгоритмічного ядра (`engines.test.ts`) | `npm test` | **25 / 25** | 26 мс (R1–R8, Power, Balance, AutoBuild) |
| Інтеграційні API-тести (`api.test.ts`) | `npm test` | **18 / 18** | 640 мс (Auth, Catalog, Configurator, Orders, Admin RBAC) |
| Цілісність БД і локальних активів (`database.test.ts`) | `npm test` | **4 / 4** | 100 мс (8 категорій, 72 товари, Zod specs, автопідбір) |
| Health-check та формат помилок (`health.test.ts`) | `npm test` | **2 / 2** | 30 мс (`/api/health`, 404 envelope) |
| **Разом автоматизовані тести** | `npm test` | **49 / 49** | **3.80 с** (4 тестові файли, 0 пропусків, 0 падінь) |
| Повна production-збірка | `npm run build` | **Пройдено** | 5.63 с (`index.css` 45.96 кБ / gzip 9.12 кБ, JS chunks gzip 287 кБ) |

---

## 2. Функціональне тестування (для таблиці розділу 3.4)

| ID | Модуль / Сценарій | Вхідні дані | Очікуваний результат | Фактичний результат | Статус / Метод |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FT-01** | Правила сумісності `R1`–`R7` (`CompatibilityEngine`) | Несумісні пари: CPU AM5 + MB LGA1700 (`R1`), DDR4 + MB DDR5 (`R2`), 4 модулі / 128 ГБ на плату ITX (`R3`), ATX у Mini-ITX (`R4`), GPU 358 мм у корпус 320 мм (`R5`), кулер AM4/165 мм/360 мм (`R6`), NVMe/SATA без портів (`R7`) | Виявлення відповідного коду помилки (`ERROR`), `isCompatible = false`, українське пояснення та рекомендація | Усі 7 правил точно діагностують конфлікти, а сумісні пари проходять із 0 помилок | **Пройдено** (Vitest) |
| **FT-02** | Розрахунок БЖ і правило `R8` / `R8_IGPU` (`PowerCalculator`) | Збірка: CPU 120 Вт + GPU 220 Вт + RAM 12 Вт + SSD 8 Вт + Cooler 8 Вт + БЖ 750 Вт; окремо CPU без iGPU без GPU | $P_{\text{total}} = 418\text{ Вт}$ (із базою 50 Вт), $P_{\text{req}} = 550\text{ Вт}$ (запас ×1.3), завантаження 56%; для слабкого БЖ — `ERROR`/`WARNING`; без iGPU — `R8_IGPU` `WARNING` | Точний збіг усіх формул і граничного випадку $500 \cdot 1.3 = 650\text{ Вт}$ без похибок округлення | **Пройдено** (Vitest) |
| **FT-03** | Індекс балансу CPU/GPU (`BalanceAnalyzer`) | Пари з різним співвідношенням `performanceScore` ($\Delta \le 20\%$, $20\% < \Delta \le 35\%$, $\Delta > 35\%$) | Статуси `BALANCED`, `SLIGHT_BOTTLENECK`, `BOTTLENECK` із зазначенням слабшої ланки (`cpu`/`gpu`) | Усі 3 діапазони та статус `INCOMPLETE` для неповної пари відпрацювали коректно | **Пройдено** (Vitest) |
| **FT-04** | Багатокритеріальний автопідбір (`AutoBuildEngine`) | `OFFICE` 22 000 ₴ (`ANY`), `OFFICE` 25 000 ₴ (`INTEL`), `GAMING` 45 000 ₴ (`AMD`), `GAMING` 75 000 ₴ (`ANY`), `WORKSTATION` 85 000 ₴ (`INTEL`), замалий бюджет 5 000 ₴ | 100% сумісна збірка в межах бюджету (0 `ERROR`), iGPU для `OFFICE`, дотримання платформи; для 5 000 ₴ — `400 INSUFFICIENT_BUDGET` із `minimumBudget` | Усі 3 сценарії на 72 товарах із БД згенерували сумісні збірки (наприклад, `GAMING` 75 000 ₴ → 73 492 ₴, індекс 94/100, Δ=11%); для 5 000 ₴ повернуто `400` | **Пройдено** (Vitest + Supertest + Браузер) |
| **FT-05** | Реєстрація, вхід, профіль (`/api/auth/*`) | Реєстрація нового `USER`, повторний email, невірний пароль, невалідний Zod-запит, `GET /api/auth/me` | `201 Created` з JWT без `passwordHash`; дублікат `409 EMAIL_ALREADY_EXISTS`; хибний пароль `401`; невалідні поля `400 VALIDATION_ERROR` | Усі коди відповідей і повідомлення українською збіглися, `passwordHash` відсутній у відповідях | **Пройдено** (Supertest + Браузер) |
| **FT-06** | Каталог, динамічні фільтри та відгуки (`/catalog`, `/product/:id`) | Категорія `cpu`, фільтр `spec.socket=AM5`, сортування `price_asc`, пагінація, додавання відгуку авторизованим `USER` | Повернення 3 сумісних AM5 CPU за зростанням ціни; динамічні фасети фільтрів; блок сумісних товарів; збереження відгуку (`201`) | Відфільтровано 3 з 9 CPU сокета AM5; 72 товари з коректними зображеннями; відгук збережено та прив’язано до користувача | **Пройдено** (Supertest + Браузер) |
| **FT-07** | Порівняння комплектуючих (`/compare`) | Додавання 2 процесорів (`Ryzen 7 7800X3D` та `Ryzen 5 7600`) і перемикання «Лише відмінності» | Зведена таблиця характеристик із підсвічуванням кращих показників та фільтрацією однакових рядків | Таблиця відобразилася коректно; режим «Лише відмінності» скоротив рядки з 14 до 9 | **Пройдено** (Браузер) |
| **FT-08** | Збережені збірки та контроль власності (`/api/builds`, `/profile`) | Створення збірки (`POST /api/builds`), спроба видалення іншим користувачем, читання та видалення власником | `201 Created`, чуже видалення відхилено `403 Forbidden`, власник успішно читає та видаляє збірку | Контроль доступу та CRUD збережених збірок відпрацювали без помилок | **Пройдено** (Supertest + Браузер) |
| **FT-09** | Кошик і транзакційне оформлення замовлення (`/cart`, `/checkout`, `/api/orders`) | Гостьове замовлення з опцією збірки (`+1 500 ₴`, 2 од. товару); замовлення з перевищенням залишку | Генерація `RL-YYYY-NNNN`, транзакційне зменшення `stock` на 2, видача `guestAccessToken`, доступ до чека лише з токеном; при нестачі — `409 INSUFFICIENT_STOCK` | Залишок зменшився рівно на 2; без токена повернуто `401`, з `?token=...` — `200`; надлишкова кількість дала `409`; у кошику опція `+1 500 ₴` коректно оновила суму (73 492 ₴ → 74 992 ₴) | **Пройдено** (Supertest + Браузер) |
| **FT-10** | Адмін-панель: CRUD товарів, статуси замовлень, аналітика та CSV (`/admin`, `/api/admin/*`) | Створення/редагування/видалення товару (вкл. невалідні `specs` і XSS `imageUrl`), скасування замовлення (`CANCELLED`), аналітика, `sales.csv` | Невалідні `specs`/`imageUrl` → `400`; при `CANCELLED` залишок `stock` повертається транзакційно, повторне відкриття → `400 ORDER_ALREADY_CANCELLED`; CSV із UTF-8 BOM | Усі сценарії CRUD, повернення `stock` до початкового значення, блокування повторного відкриття, Recharts-графіки та CSV (UTF-8 BOM) пройшли перевірку | **Пройдено** (Supertest + Браузер) |
| **FT-11** | Друковані A4-форми (`/print/build`, `/print/build/:id`, `/print/order/:id`, `/print/admin-report`) | Друк поточної та збереженої збірки ПК, товарний чек `RL-2026-0001`, адмін-звіт за 30 днів | Повна українська A4-верстка, приховування `.no-print` у `@media print`, примусово світлий контрастний аркуш навіть при Dark Mode | Усі 4 маршрути відрендерились без помилок; `.print-sheet` зберіг контраст при Dark Mode; `@media print` правила підтверджені у зібраному CSS (`index.css`) та DOM | **Пройдено** (Браузер) |

---

## 3. Нефункціональне тестування

### 3.1. Продуктивність REST API та production-сервера (`npm start`)

Вимірювання виконано серією по 5 послідовних запитів до локального production-сервера `http://localhost:4000` (PostgreSQL 16 у Docker, 72 товари, 5 демо-замовлень). Норматив за `SPEC.md` — **< 300 мс**.

| Маршрут | HTTP-статус | Середній час (мс) | Мін. (мс) | Макс. (мс) | Норматив | Вердикт |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `GET /` (SPA production bundle) | 200 | 2.3 | 1.6 | 4.4 | < 300 мс | **Відповідає** |
| `GET /configurator` (SPA fallback) | 200 | 1.7 | 1.3 | 2.2 | < 300 мс | **Відповідає** |
| `GET /api/health` | 200 | 0.7 | 0.5 | 0.9 | < 300 мс | **Відповідає** |
| `GET /api/categories` | 200 | 2.4 | 1.8 | 4.1 | < 300 мс | **Відповідає** |
| `GET /api/products?category=cpu&spec.socket=AM5&sort=price_asc` | 200 | 3.7 | 3.1 | 5.5 | < 300 мс | **Відповідає** |
| `GET /api/products/filters/motherboard` | 200 | 2.2 | 1.8 | 3.3 | < 300 мс | **Відповідає** |
| `POST /api/configurator/validate` (8 слотів) | 200 | 3.2 | 2.7 | 4.1 | < 300 мс | **Відповідає** |
| `POST /api/configurator/auto-build` (`GAMING`, 55 000 ₴) | 200 | 6.3 | 5.9 | 6.9 | < 300 мс | **Відповідає** |
| `POST /api/configurator/auto-build` (`WORKSTATION`, 85 000 ₴) | 200 | 5.3 | 5.1 | 5.7 | < 300 мс | **Відповідає** |
| `POST /api/configurator/auto-build` (`OFFICE`, 22 000 ₴) | 200 | 5.5 | 5.4 | 5.6 | < 300 мс | **Відповідає** |
| `GET /api/admin/analytics` (`ADMIN`) | 200 | 9.8 | 5.6 | 19.9 | < 300 мс | **Відповідає** |

### 3.2. Адаптивність, теми оформлення та якість фронтенду

| Критерій | Перевірені умови / сторінки | Фактичний результат | Статус |
| :--- | :--- | :--- | :---: |
| Desktop (`1280 × 900`) | Усі 11 маршрутів SPA | Коректна сітка Grid/Flexbox, 0 горизонтального скролу | **Пройдено** |
| Tablet (`768 × 1024`) | Головна (`/`), адаптивна навігація | Коректне перелаштування колонок (`bodyW = 753px ≤ 768px`) | **Пройдено** |
| Mobile (`360 × 800` / `375 × 812`) | `/`, `/cart`, `/admin`, `/print/order/:id`, `/print/admin-report` | `0` горизонтального переповнення сторінки (`bodyW ≤ viewport`, таблиці прокручуються в локальному контейнері) | **Пройдено** |
| Light / Dark Mode | Перемикач теми в `Header`, збереження в `localStorage` | Світла тема за замовчуванням; темна тема (`html.dark`) має читабельний контраст; `.print-sheet` зберігає білий аркуш і темний текст | **Пройдено** |
| Локальні зображення | 36 перевірених елементів `<img>` (`/`, `/catalog`, `/product/:id`, `/configurator`, `/admin`) | 36 / 36 завантажено з HTTP 200 (0 битих посилань, 100% локальні файли в `client/public/images/`) | **Пройдено** |
| Консоль та мережа | Повний E2E-прохід усіх ролей (Гість, `USER`, `ADMIN`) | `0` JS-помилок у консолі, `0` помилкових HTTP-запитів (`4xx`/`5xx`) | **Пройдено** |

### 3.3. Протокол аудиту безпеки (Security Audit Checklist)

| Перевірка безпеки | Механізм реалізації у коді | Результат перевірки |
| :--- | :--- | :---: |
| Хешування паролів | `bcryptjs.hash(password, 10)` у `server/src/services/authService.ts`; `passwordHash` виключено через `PUBLIC_USER_SELECT` | **Пройдено** |
| Захист JWT та алгоритм підпису | Фіксація `algorithm: 'HS256'` при підписі та `algorithms: ['HS256']` при верифікації (`server/src/utils/jwt.ts`); окремий тип `guest_order` | **Пройдено** |
| Рольова модель доступу (RBAC) | `adminRouter.use(requireAuth, requireAdmin)` у `server/src/routes/adminRoutes.ts`; перевірка власності на `/api/builds/:id` і `/api/orders/:id` | **Пройдено** (`401` без токена, `403` для `USER`) |
| Валідація вхідних даних (Zod) | Middleware `validate({ body, query, params })` на всіх маршрутах + перевірка календарних дат та локального шляху `imageUrl` (`/images/...` без `..`) | **Пройдено** (`400 VALIDATION_ERROR`) |
| Захист від SQL-ін’єкцій | 100% параметризовані запити Prisma ORM (`0` викликів `$queryRaw` / `$executeRaw`) | **Пройдено** |
| Захист від XSS та Open Redirect | `0` викликів `dangerouslySetInnerHTML`/`innerHTML`/`eval`; перевірка `safeRedirect` (`startsWith('/') && !startsWith('//')`) в `AuthPage.tsx` | **Пройдено** |
| Захист CSV-експорту (Formula Injection) | Екранування `escapeCsvCell` у `adminService.ts` нейтралізує префікси `=`, `@`, `\t`, `\r` і формульні `+-` (зберігаючи телефонні номери `+380...`) | **Пройдено** |
| HTTP-заголовки та CORS | `helmet()` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `CSP`, приховано `X-Powered-By`); явний CORS allowlist (`Origin: https://evil.example` не відбивається) | **Пройдено** |
| Цілісність складських залишків | Атомарний `updateMany({ where: { id, stock: { gte: qty } } })` у `prisma.$transaction` при замовленні та транзакційне повернення при `CANCELLED` | **Пройдено** |
| Гігієна секретів і Git | `.env` у `.gitignore`; у репозиторії відстежується лише `.env.example`; секрети та ключі відсутні | **Пройдено** |

### 3.4. Автоматизація інсталяції, розгортання та CI

- **Локальне розгортання:** `docker compose up -d` → `npm install` → `npm run db:migrate` → `npm run db:seed` → `npm run build` → `npm start` (єдиний сервер на порту `4000` обслуговує `/api` та зібраний SPA `client/dist`).
- **GitHub Actions CI (`.github/workflows/ci.yml`):** автоматичний запуск на кожен push/PR у гілку `main` із сервіс-контейнером `postgres:16-alpine` (кроки: `npm ci`, `prisma generate`, `prisma migrate deploy`, `npm run db:seed`, `npm run typecheck`, `npm test`, `npm run build`).

---

## 4. Перелік вихідних друкованих звітних форм (для п. 2.3 та Додатків)

Усі звітні форми використовують спільний модуль [PrintDocumentLayout.tsx](../client/src/components/print/PrintDocumentLayout.tsx) і глобальні стилі `@media print` ([print.css](../client/src/styles/print.css), `@page { size: A4 portrait; margin: 12mm; }`), приховують екранні елементи керування (`.no-print`) та примусово застосовують світлу контрастну палітру при друці й експорті в PDF.

| № | Назва звітної форми | Маршрут SPA | Доступ | Зміст документа |
| :-: | :--- | :--- | :--- | :--- |
| 1 | **Специфікація конфігурації ПК** | `/print/build` (поточна збірка), `/print/build/:id` (збережена) | Гість, `USER`, `ADMIN` | Фірмова шапка RigLab, метадані збірки, перелік обраних комплектуючих з SKU, технічними `<SpecBadge />`, TDP і цінами, повний протокол перевірки 8 правил сумісності (`R1`–`R8`), розрахунок енергоспоживання БЖ ($P_{\text{total}}$, $P_{\text{req}}$, % завантаження), індекс балансу CPU/GPU та підсумкова вартість (+ довідково з послугою збірки). |
| 2 | **Товарний чек / Видаткова накладна** | `/print/order/:id` (для гостя з `?token=...`) | Гість (за токеном), власник `USER`, `ADMIN` | Номер замовлення (`RL-YYYY-NNNN`), статус, реквізити постачальника (ТОВ «РігЛаб Україна», ЄДРПОУ 44819205) та покупця, умови доставки й оплати, таблиця товарів і сервісної послуги збірки (`SRV-ASM-01`), підсумок до сплати, гарантійні умови та блок підписів із місцем для печатки (`М.П.`). |
| 3 | **Звіт з реалізації та складських залишків** | `/print/admin-report` (`?from=&to=`) + експорт `/api/admin/reports/sales.csv` | Лише `ADMIN` | Звітний період, 4 зведені KPI-картки (виручка, кількість замовлень, середній чек, критичні залишки), таблиця реалізації по 8 категоріях із частками (%) та приміткою щодо послуг збірки, динаміка продажів за датами, топ-5 товарів, перелік позицій із критичним залишком (`≤ 3 шт.`), блок підпису та `М.П.`. |

---

## 5. Матриця перевикористання базових компонентів React (критерій кафедри ≥ 3 місця)

| Компонент | Розташування | Місця перевикористання у проєкті | К-сть місць |
| :--- | :--- | :--- | :-: |
| `ProductCard` | `components/common/ProductCard.tsx` | `HomePage`, `CatalogPage`, `ProductDetailPage` (сумісні товари), `SlotPickerModal`, `ComparePage` | **5** |
| `PriceDisplay` | `components/common/PriceDisplay.tsx` | `ProductCard`, `ProductDetailPage`, `ComparePage`, `ConfiguratorPage`, `BuildAnalyticsSidebar`, `SaveBuildModal`, `CartPage`, `CheckoutPage`, `ProfilePage`, `AdminOrdersTab`, `PrintBuildPage`, `PrintOrderPage`, `PrintAdminReportPage` | **13** |
| `SpecBadge` | `components/common/SpecBadge.tsx` | `ProductCard`, `ProductDetailPage`, `ComparePage`, `ConfiguratorPage`, `PrintBuildPage` | **5** |
| `StatusBadge` | `components/common/StatusBadge.tsx` | `ProductCard`, `ProductDetailPage`, `ComparePage`, `ConfiguratorPage`, `BuildAnalyticsSidebar`, `SaveBuildModal`, `CartPage`, `CheckoutPage`, `ProfilePage`, `AdminAnalyticsTab`, `AdminOrdersTab`, `AdminProductsTab`, `PrintBuildPage`, `PrintOrderPage`, `PrintAdminReportPage` | **15** |
| `Modal` | `components/ui/Modal.tsx` | `SlotPickerModal`, `AutoBuildModal`, `SaveBuildModal`, `ProductFormModal` | **4** |
| `EmptyState` | `components/common/EmptyState.tsx` | `CatalogPage`, `ComparePage`, `SlotPickerModal`, `CartPage`, `CheckoutPage`, `ProfilePage`, `AdminPage`, `AdminProductsTab`, `AdminOrdersTab`, `PrintBuildPage`, `PrintOrderPage`, `PrintAdminReportPage` | **12** |
