# Діаграми проєктування системи RigLab (для розділів 2.1–2.3 пояснювальної записки)

Цей документ містить актуальні діаграми у форматі Mermaid і текстові описи кожного структурного блоку для курсової роботи на тему **«Веб-орієнтована інформаційна система для вибору та реалізації комплектуючих комп’ютерної техніки» (RigLab)** (тема № 123, НУ «Львівська політехніка», кафедра АСУ). Усі схеми синхронізовані з фактичною реалізацією у `server/prisma/schema.prisma`, `server/src/routes/`, `server/src/services/`, `server/src/engines/`, `client/src/App.tsx` та `client/src/store/`.

---

## 1. Діаграма інформаційних потоків — DFD рівня 0 та декомпозиція IDEF0 (Розділ 2.1)

Ілюструє рух інформаційних потоків між зовнішніми сутностями (`Гість`, `Клієнт`, `Адміністратор`), п’ятьма ключовими процесами системи (`P1`–`P5`) та двома сховищами даних (`PostgreSQL 16` на сервері й `LocalStorage / Zustand` на клієнті).

```mermaid
flowchart LR
    Guest["Гість"]
    Client["Клієнт (USER)"]
    Admin["Адміністратор (ADMIN)"]

    P1(["P1: Каталог, пошук, фільтри та порівняння"])
    P2(["P2: Конфігуратор ПК, перевірка R1-R8 та автопідбір"])
    P3(["P3: Кошик і транзакційне оформлення замовлень"])
    P4(["P4: Автентифікація, профіль, збірки та відгуки"])
    P5(["P5: Адміністрування складу, аналітика та звітність"])

    D1[("D1: PostgreSQL 16 (Prisma ORM — 8 таблиць)")]
    D2[("D2: LocalStorage / Zustand (стан SPA та JWT)")]

    Guest -->|"Пошукові запити, фільтри, вибір товарів"| P1
    Guest -->|"Обрані слоти або бюджет і сценарій"| P2
    Guest -->|"Склад кошика, контакти, доставка, оплата"| P3
    Guest -->|"Дані реєстрації та входу"| P4

    Client -->|"Пошук, порівняння, фільтрація"| P1
    Client -->|"Ручна збірка, автопідбір, друк"| P2
    Client -->|"Замовлення з прив’язкою до акаунта"| P3
    Client -->|"JWT-сесія, збереження збірок, відгуки"| P4

    Admin -->|"JWT (ADMIN), CRUD товарів, статуси, дати звіту"| P5

    P1 -->|"Картки товарів, фасети фільтрів, сумісні позиції"| Guest
    P1 -->|"Таблиця порівняння (до 4 товарів)"| Client
    P2 -->|"Протокол R1-R8, потужність БЖ, баланс, A4-специфікація"| Guest
    P2 -->|"Зібрана конфігурація ПК"| Client
    P3 -->|"Підтвердження RL-YYYY-NNNN, A4-накладна, guestToken"| Guest
    P3 -->|"Створене замовлення та чек"| Client
    P4 -->|"JWT (HS256), історія замовлень, збережені збірки"| Client
    P5 -->|"KPI-дашборд, графіки, A4-звіт та sales.csv"| Admin

    P1 <-->|"Запити каталогу, фасетів, сумісних товарів"| D1
    P1 <-->|"Список порівняння (compareStore)"| D2
    P2 <-->|"Активні товари (stock > 0), specs (JSONB)"| D1
    P2 <-->|"Поточні 8 слотів збірки (configuratorStore)"| D2
    P3 <-->|"Транзакція: перевірка/списання stock, Order/OrderItem"| D1
    P3 <-->|"Позиції кошика та опція збірки (cartStore)"| D2
    P4 <-->|"User, Review, SavedBuild, SavedBuildItem, Order"| D1
    P4 <-->|"Токен JWT і тема (authStore, themeStore)"| D2
    P5 <-->|"CRUD Product, статуси Order, агрегації продажів"| D1
```

### Текстовий опис структурних блоків діаграми інформаційних потоків (DFD)

- **Зовнішня сутність «Гість»:** неавторизований відвідувач веб-додатка, який ініціює запити до каталогу, порівняння, конфігуратора, автопідбору й гостьового оформлення замовлення та отримує картки товарів, протоколи сумісності, друковані специфікації й товарний чек (за підписаним гостьовим токеном).
- **Зовнішня сутність «Клієнт (USER)»:** зареєстрований користувач, який окрім функцій гостя виконує автентифікацію, зберігає власні збірки ПК у БД, переглядає історію замовлень і публікує відгуки на комплектуючі.
- **Зовнішня сутність «Адміністратор (ADMIN)»:** привілейований користувач із роллю `ADMIN`, що керує каталогом і складськими залишками, змінює статуси замовлень, аналізує продажі та генерує зведені звіти.
- **Процес `P1` (Каталог, пошук, фільтри та порівняння):** обслуговує маршрути `GET /api/categories`, `GET /api/products`, `GET /api/products/filters/:slug`, `GET /api/products/:id`; формує динамічні фасети за полями `JSONB`, добирає сумісні товари на картці товару та підтримує клієнтське порівняння до 4 комплектуючих однієї категорії.
- **Процес `P2` (Конфігуратор ПК, перевірка R1–R8 та автопідбір):** виконує серверну валідацію конфігурації (`POST /api/configurator/validate`), автофільтрацію сумісних кандидатів для слота (`POST /api/configurator/compatible`) і багатокритеріальний автопідбір (`POST /api/configurator/auto-build`), формуючи дані для екранної аналітики та A4-специфікації (`/print/build`).
- **Процес `P3` (Кошик і транзакційне оформлення замовлень):** підтримує локальний кошик із опцією збірки ПК (`+1 500 ₴`), виконує `POST /api/orders` у межах транзакції `prisma.$transaction` з атомарним списанням `stock`, генерує номер `RL-YYYY-NNNN` і видає токен для друку накладної `/print/order/:id`.
- **Процес `P4` (Автентифікація, профіль, збірки та відгуки):** обробляє реєстрацію/вхід (`/api/auth/*`) із хешуванням паролів `bcryptjs` і підписом JWT (`HS256`), керує збереженими збірками (`/api/builds`), історією замовлень (`/api/orders/my`) та відгуками (`/api/products/:id/reviews`).
- **Процес `P5` (Адміністрування складу, аналітика та звітність):** захищений middleware `requireAuth` + `requireAdmin`; забезпечує CRUD каталогу з Zod-валідацією характеристик `specs`, транзакційну зміну статусів замовлень (із поверненням `stock` при `CANCELLED`), розрахунок KPI (`/api/admin/analytics`), друк `/print/admin-report` і експорт `/api/admin/reports/sales.csv`.
- **Сховище `D1` (PostgreSQL 16 / Prisma ORM):** централізована реляційна БД із 8 нормалізованими таблицями (3НФ) і типізованим `JSONB` для технічних специфікацій комплектуючих.
- **Сховище `D2` (LocalStorage / Zustand):** клієнтський стан SPA у 6 сторах (`authStore`, `cartStore`, `compareStore`, `configuratorStore`, `themeStore`, `toastStore`), що зберігає поточну збірку, кошик, список порівняння, тему оформлення та JWT-токен між перезавантаженнями сторінки.

### Таблиця ICOM для функціональної моделі IDEF0 (контекстна діаграма A-0 та декомпозиція A0)

| Блок IDEF0 | Входи (Input) | Керування (Control) | Механізми (Mechanism) | Виходи (Output) |
| :--- | :--- | :--- | :--- | :--- |
| **A-0** Вибір та реалізація комплектуючих ПК (RigLab) | Запити клієнтів, бюджет і сценарій використання, складські дані товарів | Правила сумісності `R1`–`R8`, формули БЖ та балансу, Zod-схеми, політики RBAC | Веб-браузер, React 19 SPA, Express REST API, рушії `server/src/engines/`, PostgreSQL 16 | Перевірені конфігурації ПК, оформлені замовлення, друковані A4-звіти, CSV-вивантаження |
| **A1** Пошук, фільтрація та порівняння комплектуючих | Пошуковий запит, категорія, технічні фільтри, список товарів для порівняння | Zod-валідатор query-параметрів, структура `Product.specs`, індекси БД | `catalogRoutes`, `catalogService`, `CatalogPage`, `ProductDetailPage`, `ComparePage` | Відфільтрований каталог, динамічні фасети, блок сумісних товарів, таблиця порівняння |
| **A2** Конфігурування та автопідбір ПК | Обрані слоти (`cpu`..`cooler`), бюджет $B$, сценарій $U$, платформа | 8 правил `R1`–`R8`, коефіцієнт запасу БЖ $k_{\text{reserve}}=1.3$, ваги згортки $S(c)$ | `CompatibilityEngine`, `PowerCalculator`, `BalanceAnalyzer`, `AutoBuildEngine`, `ConfiguratorPage` | Статус сумісності, рекомендації, розрахунок БЖ і балансу, збірка ПК, A4-специфікація |
| **A3** Оформлення та облік замовлень | Позиції кошика, опція збірки ПК, контакти, доставка й оплата | Перевірка `isActive` та `stock >= qty`, правила ACID-транзакції, JWT гостьового чека | `orderRoutes`, `orderService`, `prisma.$transaction`, `CartPage`, `CheckoutPage`, `PrintOrderPage` | Записи `Order` і `OrderItem`, оновлений `stock`, номер `RL-YYYY-NNNN`, товарний чек A4 |
| **A4** Керування обліковим записом і збірками | Дані реєстрації/входу, назва збірки, текст і оцінка відгуку | `bcryptjs` (≥ 10 раундів), JWT `HS256`, контроль власності записів (`userId`) | `authRoutes`, `buildsRouter`, `AuthPage`, `ProfilePage`, `authStore` | Токен автентифікації, збережені збірки у БД, історія замовлень, оновлений рейтинг товару |
| **A5** Адміністрування каталогу, складів та аналітики | Дані CRUD товару, новий статус замовлення, діапазон дат звіту | `requireAuth`, `requireAdmin`, Zod-схеми `specs` по 8 категоріях, захист CSV-ін’єкцій | `adminRoutes`, `adminService`, `AdminPage`, `Recharts`, `PrintAdminReportPage` | Актуальний каталог і склад, оновлені статуси (з поверненням `stock`), KPI-графіки, A4-звіт і `sales.csv` |

---

## 2. Діаграма прецедентів — UML Use Case (Розділ 2.1)

```mermaid
flowchart LR
    Guest(["Гість"])
    Client(["Клієнт (USER)"])
    Admin(["Адміністратор (ADMIN)"])

    subgraph Storefront["Підсистема вибору та реалізації комплектуючих (RigLab)"]
        UC1["UC1: Перегляд каталогу, пошук і динамічні фільтри"]
        UC2["UC2: Порівняння до 4 комплектуючих"]
        UC3["UC3: Ручний конфігуратор ПК (8 слотів, правила R1-R8)"]
        UC4["UC4: Автопідбір конфігурації під бюджет і сценарій"]
        UC5["UC5: Друк специфікації ПК (A4/PDF)"]
        UC6["UC6: Кошик і оформлення замовлення + опція збірки ПК"]
        UC7["UC7: Друк товарного чека / видаткової накладної (A4/PDF)"]
        UC8["UC8: Реєстрація та JWT-автентифікація"]
        UC9["UC9: Збереження, завантаження та видалення збірок ПК"]
        UC10["UC10: Історія та відстеження статусів власних замовлень"]
        UC11["UC11: Публікація відгуків та оцінок товарів"]
    end

    subgraph AdminPanel["Підсистема адміністрування та складського обліку"]
        UC12["UC12: CRUD товарів, specs (Zod), цін і складських залишків"]
        UC13["UC13: Обробка замовлень та транзакційне скасування"]
        UC14["UC14: Дашборд аналітики продажів (KPI + графіки Recharts)"]
        UC15["UC15: Друк звіту реалізації/залишків (A4) та експорт CSV"]
    end

    Guest --> UC1
    Guest --> UC2
    Guest --> UC3
    Guest --> UC4
    Guest --> UC5
    Guest --> UC6
    Guest --> UC7
    Guest --> UC8

    Client -.->|"успадковує права"| Guest
    Client --> UC9
    Client --> UC10
    Client --> UC11

    Admin -.->|"успадковує права"| Client
    Admin --> UC12
    Admin --> UC13
    Admin --> UC14
    Admin --> UC15
```

### Текстовий опис структурних блоків діаграми прецедентів

- **Актор «Гість»:** виконує базові користувацькі сценарії без створення облікового запису (`UC1`–`UC8`): працює з каталогом, порівнянням, інтерактивним конфігуратором, автопідбором, друком специфікації, оформленням гостьового замовлення, друком власного чека та може зареєструватися або увійти.
- **Актор «Клієнт (USER)»:** успадковує всі можливості гостя й отримує доступ до персоналізованих прецедентів (`UC9`–`UC11`), захищених middleware `requireAuth`: збереження та повторне завантаження конфігурацій у БД, перегляд історії власних замовлень і додавання відгуків (один відгук на товар від одного користувача).
- **Актор «Адміністратор (ADMIN)»:** успадковує права клієнта та додатково працює з підсистемою адміністрування (`UC12`–`UC15`), доступ до якої обмежено серверною перевіркою `requireAuth` + `requireAdmin`.
- **Підсистема «Storefront» (`UC1`–`UC11`):** об’єднує клієнтську вітрину, модулі інженерного підбору ПК, кошик/checkout, кабінет користувача та дві друковані A4-форми (специфікацію збірки й товарний чек).
- **Підсистема «AdminPanel» (`UC12`–`UC15`):** охоплює операційне керування товарним каталогом із суворою валідацією характеристик, життєвий цикл замовлень із поверненням залишків при скасуванні, візуальну аналітику продажів і формування управлінської звітності (A4 та CSV з UTF-8 BOM).

---

## 3. Діаграми послідовності — UML Sequence (Розділ 2.1)

### 3.1. Багатокритеріальний автопідбір та валідація конфігурації ПК

```mermaid
sequenceDiagram
    actor User as Користувач
    participant UI as React Configurator (AutoBuildModal)
    participant API as Express Router (/api/configurator)
    participant Service as configuratorService.runAutoBuild
    participant DB as PostgreSQL (Prisma)
    participant Engines as generateAutoBuild / validateBuild / calculatePower / analyzeBalance

    User->>UI: Задає бюджет (₴), сценарій (GAMING/WORKSTATION/OFFICE) та платформу
    UI->>API: POST /api/configurator/auto-build
    API->>API: validate(autoBuildBodySchema) — Zod-перевірка
    API->>Service: runAutoBuild(input)
    Service->>DB: product.findMany(isActive=true, stock > 0)
    DB-->>Service: Активний каталог комплектуючих із specs (JSONB)
    Service->>Engines: generateAutoBuild(catalog, request)
    Engines->>Engines: Перебір якірних CPU, нормалізація та лінійна згортка S(c)
    Engines->>Engines: Балансування бюджету (downgrade / upgrade)
    Engines->>Engines: validateBuild(slots) — 8 правил R1-R8
    Engines->>Engines: calculatePower(slots) + analyzeBalance(slots)
    Engines-->>Service: AutoBuildResultDto (slots, validation, overallScore, explanation)
    Service-->>API: Результат автопідбору
    API-->>UI: 200 OK { data }
    UI-->>User: Заповнює 8 слотів, показує сумісність, БЖ, баланс CPU/GPU та кнопку друку
```

#### Текстовий опис структурних блоків послідовності автопідбору (3.1)

- **Користувач (`User`):** ініціює запит автопідбору, задаючи максимальний бюджет у гривнях, цільовий сценарій (`GAMING`, `WORKSTATION`, `OFFICE`) та бажану платформу (`ANY`, `AMD`, `INTEL`).
- **Клієнтський інтерфейс (`UI` — `AutoBuildModal` / `ConfiguratorPage`):** збирає параметри форми, надсилає HTTP-запит `POST /api/configurator/auto-build`, оновлює стан `configuratorStore` та відображає підібрану збірку з аналітикою й кнопкою переходу до `/print/build`.
- **Маршрутизатор і валідатор (`API` — `configuratorRoutes.ts`):** приймає запит і запускає middleware `validate({ body: autoBuildBodySchema })`, що відхиляє некоректні бюджети або невалідні переліки кодом `400 VALIDATION_ERROR`.
- **Сервісний шар (`Service` — `configuratorService.runAutoBuild`):** ізолює бізнес-логіку від HTTP, завантажує актуальний перелік товарів із БД та перетворює помилку алгоритму `AutoBuildError` у структурований HTTP-статус (`400 INSUFFICIENT_BUDGET`).
- **База даних (`DB` — PostgreSQL через Prisma):** повертає лише активні позиції в наявності (`isActive = true`, `stock > 0`) разом із категоріями та JSONB-специфікаціями `specs`.
- **Алгоритмічне ядро (`Engines` — чисті функції `server/src/engines/`):** виконує детермінований підбір конфігурації, нормалізацію критеріїв, лінійну згортку $S(c)$, ітеративне балансування бюджету, фінальну перевірку 8 правил `R1`–`R8`, розрахунок енергоспоживання та оцінку балансу CPU/GPU.

### 3.2. Транзакційне оформлення замовлення та доступ до накладної

```mermaid
sequenceDiagram
    actor User as Покупець (Гість або USER)
    participant UI as React Checkout
    participant API as Express Router (/api/orders)
    participant OrderSvc as orderService.createOrder
    participant DB as PostgreSQL (Prisma)

    User->>UI: Заповнює контакти, доставку, оплату та опцію збірки ПК (+1 500 ₴)
    UI->>API: POST /api/orders
    API->>API: optionalAuth + validate(createOrderBodySchema)
    API->>OrderSvc: createOrder(input, userId?)
    OrderSvc->>DB: prisma.$transaction (BEGIN)
    OrderSvc->>DB: product.findMany (перевірка isActive та stock)
    alt Недостатньо товару на складі
        DB-->>OrderSvc: stock < requestedQty або updateMany.count !== 1
        OrderSvc->>DB: ROLLBACK
        OrderSvc-->>API: AppError 409 (INSUFFICIENT_STOCK)
        API-->>UI: 409 Conflict { error }
        UI-->>User: Українське повідомлення про нестачу залишку
    else Усі позиції в наявності
        OrderSvc->>DB: product.updateMany (stock >= qty -> decrement qty)
        OrderSvc->>DB: generateOrderNumber (RL-YYYY-NNNN)
        OrderSvc->>DB: order.create + orderItems (знімки цін і SKU)
        OrderSvc->>DB: COMMIT
        DB-->>OrderSvc: Створений запис Order + OrderItem[]
        OrderSvc->>OrderSvc: signGuestOrderToken(id, orderNumber) (JWT HS256, 30d)
        OrderSvc-->>API: OrderDto (включно з guestAccessToken)
        API-->>UI: 201 Created { data }
        UI-->>User: Екран підтвердження + перехід на /print/order/:id?token=...
    end
```

#### Текстовий опис структурних блоків послідовності оформлення замовлення (3.2)

- **Покупець (`User`):** гість або авторизований клієнт, що підтверджує склад кошика, контактні дані, спосіб доставки/оплати та опційну послугу збірки й тестування ПК (`+1 500 ₴`).
- **Сторінка оформлення (`UI` — `CheckoutPage`):** виконує клієнтську перевірку полів, передає `POST /api/orders`, очищує `cartStore` після успіху й відображає екран підтвердження з переходом на друковану накладну.
- **Шар маршрутизації (`API` — `orderRoutes.ts`):** застосовує `optionalAuth` (розпізнає `userId`, якщо передано Bearer JWT, але не блокує гостей) і `validate({ body: createOrderBodySchema })`.
- **Сервіс замовлень (`OrderSvc` — `orderService.createOrder`):** агрегує дубльовані `productId`, відкриває ACID-транзакцію `prisma.$transaction`, виконує атомарне списання `stock` з умовою `stock >= requestedQty` (захист від стану гонитви — race condition), фіксує незмінні знімки цін і SKU в `OrderItem` та після фіксації транзакції підписує окремий `guestAccessToken` (`HS256`, термін 30 днів).
- **Альтернативні гілки транзакції (`alt`):** у разі деактивації товару або нестачі залишку виконується автоматичний `ROLLBACK` і клієнт отримує `409 Conflict` (`INSUFFICIENT_STOCK`); за повної наявності транзакція фіксується (`COMMIT`) і повертається `201 Created`.

---

## 4. ER-діаграма бази даних (Розділ 2.1)

Відповідає фізичній схемі PostgreSQL 16 у `server/prisma/schema.prisma` (8 таблиць у 3НФ + типізований `JSONB` у `Product.specs`, унікальні обмеження `Review(productId, userId)` та `SavedBuildItem(buildId, slot)`, індекси пошуку й фільтрації).

```mermaid
erDiagram
    User {
        string id PK
        string email UK
        string passwordHash
        string name
        string phone
        string role
        datetime createdAt
        datetime updatedAt
    }

    Category {
        string id PK
        string slug UK
        string nameUk
        int sortOrder
        string icon
    }

    Product {
        string id PK
        string sku UK
        string name
        string brand
        string categoryId FK
        int price
        int stock
        int tdpWatts
        int performanceScore
        float rating
        int reviewsCount
        string imageUrl
        string description
        jsonb specs
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }

    Review {
        string id PK
        string productId FK
        string userId FK
        int rating
        string comment
        datetime createdAt
    }

    SavedBuild {
        string id PK
        string userId FK
        string name
        string purpose
        int totalPrice
        int estimatedWattage
        boolean isCompatible
        datetime createdAt
        datetime updatedAt
    }

    SavedBuildItem {
        string id PK
        string buildId FK
        string productId FK
        string slot
        int quantity
    }

    Order {
        string id PK
        string orderNumber UK
        string userId FK
        string customerName
        string customerEmail
        string customerPhone
        string deliveryMethod
        string deliveryAddress
        string paymentMethod
        boolean includeAssembly
        int assemblyFee
        int subtotal
        int totalAmount
        string status
        string notes
        datetime createdAt
        datetime updatedAt
    }

    OrderItem {
        string id PK
        string orderId FK
        string productId FK
        string productNameSnapshot
        string skuSnapshot
        int unitPrice
        int quantity
    }

    Category ||--o{ Product : "містить"
    Product ||--o{ Review : "отримує"
    User ||--o{ Review : "залишає"
    User ||--o{ SavedBuild : "зберігає"
    SavedBuild ||--|{ SavedBuildItem : "складається з"
    Product ||--o{ SavedBuildItem : "входить у"
    User |o--o{ Order : "оформлює (опційно)"
    Order ||--|{ OrderItem : "містить"
    Product ||--o{ OrderItem : "реалізується в"
```

### Текстовий опис сутностей та зв’язків ER-діаграми

- **`User` (Користувачі):** зберігає облікові дані (`email` унікальний, `passwordHash` у форматі bcrypt), контактну інформацію та роль (`UserRole`: `USER` або `ADMIN`). Має зв’язки `1:N` із `Review`, `SavedBuild` та опційний `0..1:N` із `Order`.
- **`Category` (Категорії комплектуючих):** довідник 8 категорій (`cpu`, `motherboard`, `gpu`, `ram`, `storage`, `psu`, `case`, `cooler`) з унікальним `slug`, українською назвою `nameUk`, порядком відображення `sortOrder` та іконкою. Пов’язана з `Product` як `1:N` (`onDelete: Restrict`).
- **`Product` (Комплектуючі):** центральна сутність каталогу й складу (`sku` унікальний, `price` у гривнях, `stock`, `tdpWatts`, `performanceScore` 1–100, агрегований `rating` і `reviewsCount`, локальний шлях `imageUrl`, прапорець м’якого видалення `isActive`). Поле `specs` типу `JSONB` зберігає категорійно-специфічні характеристики, що валідуються через Zod. Індексована за `categoryId`, `price`, `brand` та складеним індексом `(isActive, categoryId)`.
- **`Review` (Відгуки):** містить оцінку (`rating` 1–5) і текстовий коментар користувача щодо товару. Складене унікальне обмеження `@@unique([productId, userId])` запобігає дублюванню відгуків; каскадне видалення (`onDelete: Cascade`) підтримує цілісність при видаленні товару чи користувача.
- **`SavedBuild` (Збережені збірки ПК):** фіксує конфігурацію авторизованого користувача з призначенням (`BuildPurpose`: `GAMING`, `WORKSTATION`, `OFFICE`, `CUSTOM`), підсумковою вартістю `totalPrice`, розрахунковим енергоспоживанням `estimatedWattage` і прапорцем `isCompatible`.
- **`SavedBuildItem` (Позиції збереженої збірки):** асоціативна таблиця `N:M` між `SavedBuild` і `Product` із прив’язкою до слота (`slot`). Унікальний ключ `@@unique([buildId, slot])` гарантує щонайбільше один компонент у кожному слоті збірки.
- **`Order` (Замовлення):** зберігає читабельний унікальний номер `orderNumber` (`RL-YYYY-NNNN`), опційне посилання на зареєстрованого користувача (`userId` nullable, `onDelete: SetNull` для підтримки гостьового checkout і збереження бухгалтерської історії), контакти, способи доставки (`DeliveryMethod`) та оплати (`PaymentMethod`), послугу збірки (`includeAssembly`, `assemblyFee`), фінансові підсумки (`subtotal`, `totalAmount`) і статус (`OrderStatus`). Індексована за `userId`, `status`, `createdAt`.
- **`OrderItem` (Позиції замовлення):** деталізує склад замовлення та містить історичні знімки (`productNameSnapshot`, `skuSnapshot`, `unitPrice`, `quantity`), завдяки чому зміна ціни або назви товару в каталозі не спотворює раніше виставлені накладні (`onDelete: Restrict` на `Product`).

---

## 5. Загальна блок-схема алгоритму роботи системи (Розділ 2.2 — обов’язкова)

```mermaid
flowchart TD
    Start(["Початок роботи користувача в ІС RigLab"]) --> AuthChoice{"Авторизація чи гість?"}
    AuthChoice -->|"Вхід / Реєстрація (/auth)"| AuthFlow["JWT-автентифікація (HS256) та визначення ролі"]
    AuthChoice -->|"Продовжити як гість"| RoleCheck
    AuthFlow --> RoleCheck{"Роль користувача"}

    RoleCheck -->|"ADMIN"| AdminMode["Адмін-панель (/admin): аналітика, товари, замовлення"]
    AdminMode --> AdminAction{"Дія адміністратора"}
    AdminAction -->|"Товари та склад"| CrudProd["CRUD каталогу, валідація specs (Zod) і оновлення stock"]
    AdminAction -->|"Замовлення"| UpdateOrder["Зміна статусу (при CANCELLED — транзакційне повернення stock)"]
    AdminAction -->|"Звітність"| AdminReport["Друкований A4-звіт (/print/admin-report) або CSV-експорт"]

    RoleCheck -->|"Гість або USER"| ModeSelect{"Обраний модуль"}
    ModeSelect -->|"Каталог (/catalog)"| Catalog["Пошук, динамічні фільтри, порівняння (/compare), відгуки"]
    ModeSelect -->|"Конфігуратор ПК (/configurator)"| ConfigType{"Режим підбору"}

    ConfigType -->|"Автопідбір"| AutoBuild["AutoBuildEngine: бюджет + сценарій -> лінійна згортка S(c)"]
    ConfigType -->|"Ручний вибір"| ManualPick["Вибір 8 слотів із автофільтрацією сумісних позицій"]

    AutoBuild --> ValidateBuild["CompatibilityEngine (R1-R8) + PowerCalculator + BalanceAnalyzer"]
    ManualPick --> ValidateBuild
    ValidateBuild --> CompatCheck{"Є критичні помилки сумісності?"}
    CompatCheck -->|"Так"| ShowErrors["Відображення конфліктів і рекомендацій заміни"] --> ManualPick
    CompatCheck -->|"Ні"| BuildActions{"Дія зі збіркою"}
    BuildActions -->|"Друк"| PrintSpec["Друкована A4-специфікація (/print/build, /print/build/:id)"]
    BuildActions -->|"Зберегти (USER)"| SaveBuild["Збереження конфігурації у БД (/api/builds)"]
    BuildActions -->|"У кошик"| Cart

    Catalog -->|"Додати в кошик"| Cart["Кошик (/cart) + опція «Збірка та тестування ПК (+1 500 ₴)»"]
    Cart --> Checkout["Оформлення замовлення (/checkout)"]
    Checkout --> TxStock{"Транзакція: stock достатній?"}
    TxStock -->|"Ні"| StockErr["Повернення помилки 409 INSUFFICIENT_STOCK"] --> Cart
    TxStock -->|"Так"| SaveOrder["Списання stock + збереження Order і OrderItem у PostgreSQL"]
    SaveOrder --> Invoice["Підтвердження та друк накладної A4 (/print/order/:id)"]
    Invoice --> End(["Завершення сценарію"])
```

### Текстовий опис структурних блоків загального алгоритму роботи системи

- **Блок входу та визначення сесії (`Start`, `AuthChoice`, `AuthFlow`):** користувач відкриває SPA-додаток і працює або як гість, або проходить автентифікацію/реєстрацію (`/auth`) з отриманням JWT-токена (`HS256`) та визначенням ролі (`RoleCheck`).
- **Адміністративна гілка (`AdminMode`, `AdminAction`, `CrudProd`, `UpdateOrder`, `AdminReport`):** для ролі `ADMIN` відкривається панель `/admin` із трьома напрямами дій: керування товарами й валідованими характеристиками `specs`, обробка замовлень (зі зворотним транзакційним зарахуванням залишків у разі скасування) та генерація аналітичної звітності у форматах A4 і CSV.
- **Гілка каталогу (`ModeSelect`, `Catalog`):** дозволяє шукати комплектуючі за назвою/SKU/брендом, застосовувати динамічні фасетні фільтри, переглядати картки товарів із сумісними позиціями й відгуками, порівнювати до 4 моделей у `/compare` та додавати обрані позиції до кошика.
- **Гілка конфігурування ПК (`ConfigType`, `AutoBuild`, `ManualPick`, `ValidateBuild`):** підтримує два режими підбору — автоматичний (за бюджетом, сценарієм і платформою через `AutoBuildEngine`) та ручний (по 8 слотах із автофільтрацією сумісних кандидатів). Обидва режими проходять через єдиний конвеєр перевірки `CompatibilityEngine` (`R1`–`R8`), `PowerCalculator` і `BalanceAnalyzer`.
- **Контур усунення конфліктів і дії зі збіркою (`CompatCheck`, `ShowErrors`, `BuildActions`, `PrintSpec`, `SaveBuild`):** за наявності критичних помилок (`ERROR`) користувачеві виводяться пояснення й рекомендації заміни з поверненням до вибору слота; сумісну збірку можна роздрукувати у форматі A4, зберегти в особистому кабінеті (`USER`) або перенести одним кліком у кошик.
- **Контур реалізації та звітності (`Cart`, `Checkout`, `TxStock`, `StockErr`, `SaveOrder`, `Invoice`, `End`):** у кошику регулюється кількість товарів і додається опція збірки ПК; на етапі checkout серверна транзакція перевіряє й атомарно списує залишки (при нестачі повертає `409 INSUFFICIENT_STOCK` до кошика), створює замовлення та відкриває друковану видаткову накладну A4.

---

## 6. Деталізована блок-схема алгоритму багатокритеріального автопідбору ПК (Розділ 2.2)

Відповідає реалізації `generateAutoBuild` у `server/src/engines/autoBuildEngine.ts`.

```mermaid
flowchart TD
    S(["Вхід: бюджет B, сценарій U, платформа"]) --> Load["Відібрати активні товари зі stock > 0 по 8 категоріях"]
    Load --> FilterCPU["Фільтрація CPU за платформою (AMD/INTEL/ANY) та iGPU для OFFICE"]
    FilterCPU --> LoopCPU{"Наступний якірний CPU у пулі?"}

    LoopCPU -->|"Так"| Anchor["buildForAnchorCpu: підбір MB -> RAM -> Storage -> GPU -> Cooler -> Case -> PSU за квотами b_k і max S(c)"]
    Anchor --> BuiltCheck{"Усі обов’язкові слоти підібрано?"}
    BuiltCheck -->|"Ні"| LoopCPU
    BuiltCheck -->|"Так"| OverBudget{"Сума збірки > B?"}

    OverBudget -->|"Так"| Downgrade["downgradeToFitBudget: ітеративне зниження понад квоту без порушення R1-R8"]
    Downgrade --> FitsCheck{"Сума <= B і сумісність без ERROR?"}
    FitsCheck -->|"Ні (зафіксувати minBudget)"| LoopCPU
    FitsCheck -->|"Так"| UpgradeCheck

    OverBudget -->|"Ні"| UpgradeCheck{"Залишок бюджету > 8%?"}
    UpgradeCheck -->|"Так"| Upgrade["upgradeWithRemainingBudget: апгрейд за пріоритетом сценарію (+ парний БЖ/кулер)"]
    UpgradeCheck -->|"Ні"| Fitness
    Upgrade --> Fitness["validateBuild + evaluateOverallFitness (продуктивність, баланс CPU/GPU, попередження)"]
    Fitness --> UpdateBest["Оновити bestCandidate за max overallScore"]
    UpdateBest --> LoopCPU

    LoopCPU -->|"Пул вичерпано"| HasBest{"Знайдено хоча б 1 валідну збірку?"}
    HasBest -->|"Ні"| Fail(["AutoBuildError: INSUFFICIENT_BUDGET + minimumBudget"])
    HasBest -->|"Так"| Done(["Повернути AutoBuildResultDto (100% сумісна збірка + пояснення)"])
```

### Текстовий опис етапів алгоритму `AutoBuildEngine`

- **Ініціалізація та формування пулів (`S`, `Load`, `FilterCPU`):** на вхід надходять бюджет $B$, сценарій $U \in \{\text{GAMING}, \text{WORKSTATION}, \text{OFFICE}\}$ та бажана платформа. Каталог фільтрується за `isActive = true` і `stock > 0`, розбивається на 8 категорійних пулів, а пул процесорів додатково обмежується за брендом платформи та наявністю вбудованої графіки (`hasIntegratedGpu`) для офісного сценарію.
- **Цикл перебору якірних процесорів (`LoopCPU`, `Anchor`, `BuiltCheck`):** для кожного кандидата CPU функція `buildForAnchorCpu` конструктивно заповнює решту слотів у порядку жорстких залежностей (`Motherboard` → `RAM` → `Storage` → `GPU` за потреби → `Cooler` → `Case` → `PSU`), застосовуючи цільові квоти бюджету $b_k$ та максимізуючи інтегральну оцінку лінійної згортки $S(c)$ (`calculateCandidateScore`). Якщо для обраного CPU не вдається зібрати повний сумісний комплект, цикл переходить до наступного кандидата.
- **Узгодження при перевищенні бюджету (`OverBudget`, `Downgrade`, `FitsCheck`):** якщо вартість перевищує $B$, викликається `downgradeToFitBudget` (до 32 ітерацій), який покроково замінює компоненти з найбільшим перевищенням квоти й найкращим співвідношенням економії до втрати продуктивності, зберігаючи 0 критичних помилок `R1`–`R8`, запас потужності БЖ і тепловий запас кулера. Якщо збірка все одно дорожча за $B$, фіксується мінімально досяжний бюджет `minimumBudget`.
- **Дооптимізація вільного залишку (`UpgradeCheck`, `Upgrade`):** якщо після підбору лишається понад 8% невикористаного бюджету, `upgradeWithRemainingBudget` (до 16 проходів) підвищує клас пріоритетних для сценарію компонентів (`UPGRADE_PRIORITY`, наприклад GPU/CPU для `GAMING`, CPU/RAM для `WORKSTATION`), за потреби синхронно підсилюючи БЖ або кулер.
- **Оцінка якості та вибір переможця (`Fitness`, `UpdateBest`, `HasBest`, `Fail`, `Done`):** кожна валідна збірка перевіряється через `validateBuild` і отримує комплексну оцінку `overallScore` (зважена продуктивність, баланс CPU/GPU, повнота використання бюджету, штраф за `WARNING`). Після вичерпання пулу CPU повертається найкращий сумісний варіант із текстовим поясненням (`AutoBuildResultDto`) або помилка `AutoBuildError` із підказкою мінімального бюджету.

---

## 7. Структурна схема веб-інтерфейсу та навігації SPA (Розділ 2.3)

Відповідає фактичним маршрутам React Router v7 у `client/src/App.tsx` (**13 сторінок-компонентів / 14 маршрутів SPA**: 10 інтерактивних сторінок + 4 маршрути для 3 друкованих A4-форм; невідомі шляхи `*` перенаправляються на `/`).

```mermaid
flowchart TD
    subgraph Layout["Спільний каркас MainLayout (Header + Навігація + Тема + Лічильники + Footer)"]
        subgraph PublicPages["Вітрина та підбір комплектуючих"]
            Home["/ — Головна сторінка (HomePage)"]
            Catalog["/catalog — Каталог комплектуючих (CatalogPage)"]
            Product["/product/:id — Картка товару (ProductDetailPage)"]
            Compare["/compare — Порівняння до 4 товарів (ComparePage)"]
            Config["/configurator — Конфігуратор ПК + Автопідбір (ConfiguratorPage)"]
            Cart["/cart — Кошик (CartPage)"]
            Checkout["/checkout — Оформлення замовлення (CheckoutPage)"]
        end

        subgraph AccountAdmin["Автентифікація, кабінет і адміністрування"]
            Auth["/auth — Вхід / Реєстрація (AuthPage)"]
            Profile["/profile — Особистий кабінет USER (ProfilePage)"]
            Admin["/admin — Адмін-панель ADMIN (AdminPage)"]
        end

        subgraph PrintReports["Друковані звітні форми (@media print A4)"]
            PrintBuild["/print/build та /print/build/:id — Специфікація ПК (PrintBuildPage)"]
            PrintOrder["/print/order/:id — Товарний чек / Накладна (PrintOrderPage)"]
            PrintAdmin["/print/admin-report — Звіт продажів і залишків + CSV (PrintAdminReportPage)"]
        end
    end

    Home --> Catalog
    Home --> Config
    Home --> Product
    Home --> Auth

    Catalog --> Product
    Catalog --> Compare
    Catalog --> Cart

    Product --> Cart
    Product --> Config
    Product --> Compare

    Config --> Cart
    Config --> Profile
    Config --> PrintBuild

    Cart --> Checkout
    Checkout --> PrintOrder

    Auth --> Profile
    Auth --> Admin

    Profile --> Config
    Profile --> PrintOrder
    Profile --> PrintBuild

    Admin --> PrintOrder
    Admin --> PrintAdmin
```

### Текстовий опис структурних блоків інтерфейсу та навігації SPA

- **Спільний каркас `MainLayout` (`Header`, `Footer`, `ToastContainer`):** обгортає всі маршрути SPA, забезпечує навігацію верхнього рівня, індикатори кількості товарів у кошику/порівнянні/конфігураторі, перемикач Light/Dark теми (`themeStore`) та автоматично приховується під час друку завдяки класу `.no-print` у `client/src/styles/print.css`.
- **Блок «Вітрина та підбір комплектуючих» (7 інтерактивних сторінок):**
  - `/` (`HomePage`) — стартова точка з переходами в конфігуратор, автопідбір, 8 категорій і популярні комплектуючі;
  - `/catalog` (`CatalogPage`) — пошук, динамічні фільтри категорій, сортування, серверна пагінація;
  - `/product/:id` (`ProductDetailPage`) — повна таблиця характеристик, блок сумісних комплектуючих і відгуки;
  - `/compare` (`ComparePage`) — порівняння до 4 товарів із підсвічуванням кращих значень і фільтром «Лише відмінності»;
  - `/configurator` (`ConfiguratorPage`) — 8 слотів компонентів, панель аналітики (`BuildAnalyticsSidebar`) та модальні вікна `SlotPickerModal`, `AutoBuildModal`, `SaveBuildModal`;
  - `/cart` (`CartPage`) — керування кількістю позицій, перевірка залишків, опція «Збірка та тестування ПК (+1 500 ₴)»;
  - `/checkout` (`CheckoutPage`) — форма замовлення для гостей і авторизованих клієнтів та екран підтвердження.
- **Блок «Автентифікація, кабінет і адміністрування» (3 інтерактивні сторінки):**
  - `/auth` (`AuthPage`) — форми входу й реєстрації з безпечним редиректом (`safeRedirect`) у кабінет або адмінку;
  - `/profile` (`ProfilePage`, роль `USER`) — історія замовлень із переходом на накладні та збережені збірки із завантаженням назад у конфігуратор або на друк;
  - `/admin` (`AdminPage`, роль `ADMIN`) — три вкладки (`AdminAnalyticsTab`, `AdminProductsTab` + `ProductFormModal`, `AdminOrdersTab`) і експорт `sales.csv`.
- **Блок «Друковані звітні форми» (3 сторінки-компоненти на 4 маршрутах SPA):**
  - `/print/build` та `/print/build/:id` (`PrintBuildPage`) — друкована A4-специфікація поточної або збереженої конфігурації ПК;
  - `/print/order/:id` (`PrintOrderPage`) — товарний чек / видаткова накладна (доступна власнику, адміністратору або гостю за `?token=...`);
  - `/print/admin-report` (`PrintAdminReportPage`) — зведений звіт продажів і критичних залишків для адміністратора за обраний період.
