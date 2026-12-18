# Діаграми проєктування системи RigLab (для розділів 2.1–2.3 пояснювальної записки)

Цей документ містить актуальні діаграми у форматі Mermaid для курсової роботи на тему **«Веб-орієнтована інформаційна система для вибору та реалізації комплектуючих комп’ютерної техніки (RigLab)»**, повністю синхронізовані з фактичною реалізацією у `server/prisma/schema.prisma`, `server/src/routes/`, `server/src/engines/` та `client/src/App.tsx`.

---

## 1. ER-діаграма бази даних (Розділ 2.1)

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

---

## 2. Діаграма прецедентів — Use Case (Розділ 2.1)

```mermaid
flowchart LR
    Guest(["Гість"])
    Client(["Клієнт (USER)"])
    Admin(["Адміністратор (ADMIN)"])

    subgraph Storefront["Підсистема вибору та реалізації комплектуючих (RigLab)"]
        UC1["Перегляд каталогу, пошук і динамічні фільтри"]
        UC2["Порівняння до 4 комплектуючих"]
        UC3["Ручний конфігуратор ПК (8 слотів, правила R1–R8)"]
        UC4["Автопідбір конфігурації під бюджет і сценарій"]
        UC5["Друк специфікації ПК (A4/PDF)"]
        UC6["Кошик і оформлення замовлення + опція збірки ПК"]
        UC7["Друк товарного чека / видаткової накладної (A4/PDF)"]
        UC8["Реєстрація та JWT-автентифікація"]
        UC9["Збереження, завантаження та видалення збірок ПК"]
        UC10["Історія та відстеження статусів власних замовлень"]
        UC11["Публікація відгуків та оцінок товарів"]
    end

    subgraph AdminPanel["Підсистема адміністрування та складського обліку"]
        UC12["CRUD товарів, specs (Zod), цін і складських залишків"]
        UC13["Обробка замовлень та транзакційне скасування"]
        UC14["Дашборд аналітики продажів (KPI + графіки Recharts)"]
        UC15["Друк звіту реалізації/залишків (A4) та експорт CSV"]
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

---

## 3. Діаграми послідовності — Sequence (Розділ 2.1)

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
    Engines->>Engines: validateBuild(slots) — 8 правил R1–R8
    Engines->>Engines: calculatePower(slots) + analyzeBalance(slots)
    Engines-->>Service: AutoBuildResultDto (slots, validation, overallScore, explanation)
    Service-->>API: Результат автопідбору
    API-->>UI: 200 OK { data }
    UI-->>User: Заповнює 8 слотів, показує статус сумісності, БЖ, баланс CPU/GPU та кнопку «Друк (A4)»
```

### 3.2. Транзакційне оформлення замовлення та доступ до накладної

```mermaid
sequenceDiagram
    actor User as Покупець (Гість або USER)
    participant UI as React Checkout
    participant API as Express Router (/api/orders)
    participant OrderSvc as orderService.createOrder
    participant DB as PostgreSQL (Prisma)

    User->>UI: Заповнює контакти, доставку, оплату та опцію «Збірка ПК (+1 500 ₴)»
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

---

## 4. Загальна блок-схема алгоритму роботи системи (Розділ 2.2 — обов’язкова)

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

    ConfigType -->|"Автопідбір"| AutoBuild["AutoBuildEngine: бюджет + сценарій → лінійна згортка S(c)"]
    ConfigType -->|"Ручний вибір"| ManualPick["Вибір 8 слотів із автофільтрацією сумісних позицій"]

    AutoBuild --> ValidateBuild["CompatibilityEngine (R1–R8) + PowerCalculator + BalanceAnalyzer"]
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

---

## 5. Деталізована блок-схема алгоритму багатокритеріального автопідбору ПК (Розділ 2.2)

Відповідає реалізації `generateAutoBuild` у `server/src/engines/autoBuildEngine.ts`.

```mermaid
flowchart TD
    S(["Вхід: бюджет B, сценарій U, платформа"]) --> Load["Відібрати активні товари зі stock > 0 по 8 категоріях"]
    Load --> FilterCPU["Фільтрація CPU за платформою (AMD/INTEL/ANY) та iGPU для OFFICE"]
    FilterCPU --> LoopCPU{"Наступний якірний CPU у пулі?"}

    LoopCPU -->|"Так"| Anchor["buildForAnchorCpu: підбір MB → RAM → Storage → GPU (якщо потрібна) → Cooler → Case → PSU за квотами b_k і max S(c)"]
    Anchor --> BuiltCheck{"Усі обов’язкові слоти підібрано?"}
    BuiltCheck -->|"Ні"| LoopCPU
    BuiltCheck -->|"Так"| OverBudget{"Сума збірки > B?"}

    OverBudget -->|"Так"| Downgrade["downgradeToFitBudget: ітеративне зниження компонента понад квоту без порушення R1–R8"]
    Downgrade --> FitsCheck{"Сума <= B і сумісність без ERROR?"}
    FitsCheck -->|"Ні (зафіксувати minBudget)"| LoopCPU
    FitsCheck -->|"Так"| UpgradeCheck

    OverBudget -->|"Ні"| UpgradeCheck{"Залишок бюджету > 8%?"}
    UpgradeCheck -->|"Так"| Upgrade["upgradeWithRemainingBudget: апгрейд за пріоритетом сценарію (+ парний БЖ/кулер)"]
    UpgradeCheck -->|"Ні"| Fitness
    Upgrade --> Fitness["validateBuild + evaluateOverallFitness (продуктивність, баланс CPU/GPU, відсутність попереджень)"]
    Fitness --> UpdateBest["Оновити bestCandidate за max overallScore"]
    UpdateBest --> LoopCPU

    LoopCPU -->|"Пул вичерпано"| HasBest{"Знайдено хоча б 1 валідну збірку?"}
    HasBest -->|"Ні"| Fail(["AutoBuildError: INSUFFICIENT_BUDGET + minimumBudget"])
    HasBest -->|"Так"| Done(["Повернути AutoBuildResultDto (100% сумісна збірка + пояснення)"])
```

---

## 6. Структурна схема веб-інтерфейсу та навігації SPA (Розділ 2.3)

Відповідає маршрутам React Router v7 у `client/src/App.tsx`.

```mermaid
flowchart TD
    Home["/ — Головна сторінка"]
    Catalog["/catalog — Каталог комплектуючих"]
    Product["/product/:id — Картка товару"]
    Compare["/compare — Порівняння (до 4 товарів)"]
    Config["/configurator — Конфігуратор ПК + Автопідбір"]
    Cart["/cart — Кошик"]
    Checkout["/checkout — Оформлення замовлення"]
    Auth["/auth — Вхід / Реєстрація"]
    Profile["/profile — Особистий кабінет (USER)"]
    Admin["/admin — Адмін-панель (ADMIN)"]

    PrintBuild["/print/build, /print/build/:id — Специфікація ПК (A4)"]
    PrintOrder["/print/order/:id — Товарний чек / Накладна (A4)"]
    PrintAdmin["/print/admin-report — Звіт продажів і залишків (A4 + CSV)"]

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
