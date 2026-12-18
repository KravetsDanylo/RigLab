# AGENTS.md — RigLab (Курсовий проєкт)

## 1. Про проєкт
**Тема:** Веб-орієнтована інформаційна система для вибору та реалізації комплектуючих комп’ютерної техніки (**RigLab**).
**Призначення:** Курсова робота з дисципліни «Веб-технології та веб-дизайн» (НУ «Львівська політехніка», кафедра АСУ, спец. 122 «Комп’ютерні науки»).
**Ключова документація:**
- Технічне завдання та контракти: `SPEC.md`
- Поетапний план і поточний прогрес: `PLAN.md`
- Діаграми для пояснювальної записки: `docs/diagrams.md`

Перед початком будь-якого етапу звіряйся зі `SPEC.md` та `PLAN.md`. Після завершення задач оновлюй чекбокси в `PLAN.md`.

---

## 2. Затверджений стек технологій
- **Runtime / Менеджер пакетів:** Node.js 24+, `npm` (npm workspaces).
- **Мова:** TypeScript (`strict: true`) для фронтенду, бекенду та спільних типів.
- **Frontend (`client/`):** React 19, Vite, React Router v7, Tailwind CSS v4, Zustand (кошик, конфігуратор, порівняння, автентифікація, тема), `lucide-react`, `recharts`.
- **Backend (`server/`):** Express, Zod (валідація запитів і `specs`), JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `helmet`.
- **Database:** PostgreSQL 16 (через `docker-compose.yml`) + Prisma ORM.
- **Тестування:** Vitest (unit-тести движків і мат. моделі) + Supertest (інтеграційні API-тести).

---

## 3. Структура монорепо
```text
kursach/
├── client/                 # React + Vite SPA
│   ├── public/images/      # Локальні зображення комплектуючих (офлайн-стійкі)
│   └── src/
│       ├── components/ui/  # Базові UI-компоненти (Button, Card, Badge, Modal, Input, Select, Skeleton)
│       ├── components/common/ # Доменні перевикористовувані компоненти (ProductCard, PriceDisplay, SpecBadge, StatusBadge, EmptyState)
│       ├── components/layout/ # Header, Footer, MainLayout, AdminLayout
│       ├── pages/          # Сторінки маршрутів (Catalog, ProductDetail, Configurator, Compare, Cart, Checkout, Profile, Admin, Print*)
│       ├── services/       # Типізований HTTP-клієнт до /api
│       ├── store/          # Zustand stores
│       └── styles/         # Tailwind + @media print стилі
├── server/                 # Node.js + Express REST API
│   ├── prisma/             # schema.prisma, migrations/, seed.ts
│   └── src/
│       ├── routes/         # Тільки мапінг HTTP-маршрутів + middleware
│       ├── controllers/    # Парсинг req/res, виклик services/engines
│       ├── services/       # Бізнес-логіка та запити Prisma
│       ├── engines/        # Чисті функції: CompatibilityEngine, PowerCalculator, AutoBuildEngine, BalanceAnalyzer
│       ├── middlewares/    # auth, requireAdmin, validate(zod), errorHandler
│       ├── validators/     # Zod-схеми запитів і характеристик категорій
│       └── tests/          # Vitest unit та Supertest API-тести
├── shared/                 # Спільні TypeScript-типи та константи (категорії, ролі, статуси, інтерфейси specs)
├── docs/                   # Mermaid-діаграми та протоколи тестування для пояснювальної записки
├── .agents/skills/         # Проєктні скіли для повторюваних процедур
├── docker-compose.yml      # PostgreSQL контейнер
└── package.json            # Кореневі скрипти монорепо
```

---

## 4. Стандартні команди
Усі команди запускаються з кореня репозиторію:
- `docker compose up -d` — запуск локальної PostgreSQL.
- `npm install` — встановлення залежностей усіх workspace.
- `npm run db:migrate` — застосування міграцій Prisma.
- `npm run db:seed` — наповнення БД демо-даними (~72 комплектуючі, користувачі, демо-замовлення).
- `npm run dev` — одночасний запуск `server` (порт `4000`) та `client` (порт `5173` з proxy `/api`).
- `npm run build` — повна production-збірка `shared`, `server` та `client`.
- `npm start` — запуск зібраного сервера (віддає API та зібраний клієнт).
- `npm test` — запуск Vitest unit- і API-тестів.
- `npm run typecheck` — перевірка типів TypeScript у всіх workspace.

---

## 5. Жорсткі правила розробки

### Мова, локалізація та дизайн
- Усі тексти інтерфейсу, повідомлення про помилки для користувача, назви статусів, звіти та описи товарів у seed мають бути **українською мовою**.
- Валюта — **українська гривня (`₴`)**, форматування через `Intl.NumberFormat('uk-UA')` (наприклад: `14 999 ₴`).
- Назви файлів, змінних, API-ендпоінтів, колонок БД і ключів JSON — **англійською**.
- **Тема за замовчуванням — світла** (для охайних скріншотів у пояснювальній записці) з робочим перемикачем **Dark Mode** (`class="dark"` на `<html>`, збереження в `localStorage`).
- Верстка адаптивна (Desktop 1280px+, Tablet 768px, Mobile 360px+) з використанням Tailwind Flexbox та Grid.

### Якість коду та архітектурні обмеження
- **TypeScript strict:** заборонено `any`, `@ts-ignore`, `@ts-expect-error` без критичної причини.
- **Чітке розділення шарів на бекенді:**
  - `routes/` не містять бізнес-логіки й викликів Prisma.
  - `controllers/` не виконують прямих запитів до Prisma — делегують у `services/` або `engines/`.
  - `engines/` (`CompatibilityEngine`, `PowerCalculator`, `AutoBuildEngine`, `BalanceAnalyzer`) — **чисті детерміновані функції** без залежності від Express чи Prisma.
- **Єдиний формат відповідей API:**
  - Успіх: `{ data: ..., meta?: { total, page, limit, totalPages } }`.
  - Помилка: `{ error: { code: string, message: string, details?: unknown } }`.
- **Цілісність даних:** створення та скасування замовлення (списання/повернення `stock`) обов’язково виконуються всередині `prisma.$transaction(...)`.
- **Перевикористання компонент (вимога кафедри — 3+ місця):** базові компоненти (`ProductCard`, `PriceDisplay`, `SpecBadge`, `StatusBadge`, `Modal`, `EmptyState`) не дублюються між сторінками, а перевикористовуються з `components/ui/` та `components/common/`.
- **Зображення:** усі зображення каталогу зберігаються локально в `client/public/images/` (жодних зовнішніх hotlink-посилань, що можуть зламатися офлайн).
- **Друковані звіти:** сторінки звітів обов’язково мають стилі `@media print` (А4, приховані кнопки/навігація, світлий фон, контрастні таблиці).

### Безпека та Git / CI
- Паролі зберігаються виключно як `bcryptjs`-хеш (≥ 10 раундів).
- Доступ до `/api/admin/*` захищений серверним middleware `requireAuth` + `requireAdmin`.
- Усі вхідні тіла, query- та route-параметри валідуються через Zod.
- Секрети (`DATABASE_URL`, `JWT_SECRET`) зберігаються лише в `.env`; у git комітиться тільки `.env.example`.
- Історія змін ведеться у гілці `main` атомарними комітами у форматі **Conventional Commits** після кожного завершеного кроку/етапу з пушем на GitHub (`origin main`) після проходження локальних перевірок; кожен push перевіряється через `.github/workflows/ci.yml`.

---

## 6. Скіли проєкту (використовуй за призначенням)
- `.agents/skills/ui-design-system/SKILL.md` — при створенні або рефакторингу UI-компонент, сторінок, теми та `@media print`.
- `.agents/skills/backend-api/SKILL.md` — при додаванні нових маршрутів, контролерів, сервісів і Zod-валідаторів.
- `.agents/skills/db-migrations/SKILL.md` — при зміні `schema.prisma`, створенні міграцій або оновленні `seed.ts`.
- `.agents/skills/pc-engines/SKILL.md` — при роботі з алгоритмами сумісності, розрахунком БЖ, автопідбором та балансом CPU/GPU.
- `.agents/skills/feature-verify/SKILL.md` — після реалізації кожної фічі/етапу для повної верифікації.
- `.agents/skills/git-workflow/SKILL.md` — при комітах, пушах на GitHub та оновленні GitHub Actions CI.
- `.agents/skills/coursework-docs/SKILL.md` — при генерації/оновленні Mermaid-діаграм, таблиць тестування та матеріалів для пояснювальної записки.
- `.agents/skills/unslop/SKILL.md` — локальний скіл (ігнорується в `.gitignore`): використовувати для поекранного UI-аудиту та полірування вже зверстаних сторінок на Етапі 6.5, не порушуючи правила `AGENTS.md` та `ui-design-system` (українська локалізація, світла тема за замовчуванням + робочий Dark Mode, узгодження токенів у `client/src/styles/index.css` і спільних компонентів у `components/ui/` та `components/common/`, без зміни бізнес-логіки й із сумісністю під майбутні стилі `@media print`).
