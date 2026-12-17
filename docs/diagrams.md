# Діаграми проєктування системи PCForge (для розділів 2.1–2.3 пояснювальної записки)

Цей документ містить актуальні діаграми у форматі Mermaid, узгоджені зі `SPEC.md`. Їх можна експортувати у PNG/SVG (через Mermaid Live Editor або VS Code) і вставляти безпосередньо в пояснювальну записку та додатки.

---

## 1. ER-діаграма бази даних (Розділ 2.1)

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
    User ||--o{ Order : "оформлює (опційно)"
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

    subgraph Storefront["Підсистема вибору та реалізації (PCForge)"]
        UC1["Перегляд каталогу, пошук і фільтрація"]
        UC2["Порівняння характеристик комплектуючих"]
        UC3["Ручний конфігуратор ПК із перевіркою сумісності"]
        UC4["Автопідбір збірки під бюджет і сценарій"]
        UC5["Друк специфікації ПК (A4/PDF)"]
        UC6["Кошик і оформлення замовлення + опція збірки"]
        UC7["Друк товарного чека / накладної"]
        UC8["Реєстрація та автентифікація (JWT)"]
        UC9["Збереження та редагування збірок ПК"]
        UC10["Історія та відстеження статусів замовлень"]
        UC11["Додавання відгуків та оцінок"]
    end

    subgraph AdminPanel["Підсистема адміністрування та обліку"]
        UC12["CRUD комплектуючих, цін і складських залишків"]
        UC13["Обробка замовлень та зміна статусів"]
        UC14["Перегляд дашборду аналітики продажів"]
        UC15["Друк звіту продажів/залишків та експорт CSV"]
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

### 3.1. Автопідбір та валідація конфігурації ПК

```mermaid
sequenceDiagram
    actor User as Користувач
    participant UI as React Configurator
    participant API as Express API
    participant Service as ConfiguratorService
    participant DB as PostgreSQL (Prisma)
    participant Engines as AutoBuild / Compatibility / Power / Balance

    User->>UI: Вводить бюджет (₴), сценарій і платформу
    UI->>API: POST /api/configurator/auto-build
    API->>API: Валідація тіла запиту (Zod)
    API->>Service: autoBuild(budget, purpose, platform)
    Service->>DB: Вибірка активних товарів (stock > 0) по 8 категоріях
    DB-->>Service: Масив комплектуючих із specs (JSONB)
    Service->>Engines: AutoBuildEngine.generate(...)
    Engines->>Engines: Нормалізація, лінійна згортка S(c), конструктивний підбір
    Engines->>Engines: CompatibilityEngine.validate(build) (8 правил)
    Engines->>Engines: PowerCalculator.calculate(build)
    Engines->>Engines: BalanceAnalyzer.analyze(cpu, gpu)
    Engines-->>Service: Оптимальна сумісна збірка + метрики
    Service-->>API: DTO збірки, сумісність, потужність БЖ, баланс
    API-->>UI: 200 OK { data }
    UI-->>User: Відображає 8 слотів, статус сумісності, графік БЖ і кнопку «У кошик»
```

### 3.2. Транзакційне оформлення замовлення

```mermaid
sequenceDiagram
    actor User as Покупець (Гість або USER)
    participant UI as React Checkout
    participant API as Express API
    participant OrderSvc as OrderService
    participant DB as PostgreSQL (Prisma)

    User->>UI: Заповнює дані доставки, оплати та опцію «Збірка ПК»
    UI->>API: POST /api/orders
    API->>API: optionalAuth + Zod-валідація
    API->>OrderSvc: createOrder(dto, userId?)
    OrderSvc->>DB: BEGIN TRANSACTION
    OrderSvc->>DB: Читання актуальних цін і stock обраних Product
    alt Недостатньо товару на складі
        DB-->>OrderSvc: stock < requestedQuantity
        OrderSvc->>DB: ROLLBACK
        OrderSvc-->>API: AppError 409 (INSUFFICIENT_STOCK)
        API-->>UI: 409 Conflict з українським повідомленням
        UI-->>User: Повідомлення про нестачу на складі
    else Усі позиції доступні
        OrderSvc->>DB: UPDATE Product SET stock = stock - qty
        OrderSvc->>DB: INSERT Order + OrderItem (фіксація цін)
        OrderSvc->>DB: COMMIT
        DB-->>OrderSvc: Створене замовлення (orderNumber)
        OrderSvc-->>API: Order DTO
        API-->>UI: 201 Created { data }
        UI-->>User: Екран підтвердження + кнопка «Друкувати накладну»
    end
```

---

## 4. Загальна блок-схема алгоритму роботи системи (Розділ 2.2 — обов’язкова)

```mermaid
flowchart TD
    Start(["Початок роботи користувача в системі"]) --> AuthChoice{"Авторизація чи гість?"}
    AuthChoice -->|"Вхід / Реєстрація"| AuthFlow["JWT-автентифікація та визначення ролі"]
    AuthChoice -->|"Продовжити як гість"| RoleCheck
    AuthFlow --> RoleCheck{"Роль користувача"}

    RoleCheck -->|"ADMIN"| AdminMode["Адмін-панель: склад, товари, замовлення, аналітика"]
    AdminMode --> AdminAction{"Дія адміністратора"}
    AdminAction -->|"Товари / склад"| CrudProd["Оновлення каталогу і stock у PostgreSQL"]
    AdminAction -->|"Замовлення"| UpdateOrder["Зміна статусу (при CANCELLED — повернення stock)"]
    AdminAction -->|"Звітність"| AdminReport["Генерація друкованого A4-звіту / CSV-експорт"]

    RoleCheck -->|"Гість або USER"| ModeSelect{"Обраний режим роботи"}
    ModeSelect -->|"Каталог"| Catalog["Пошук, технічні фільтри, порівняння, відгуки"]
    ModeSelect -->|"Конфігуратор ПК"| ConfigType{"Ручний чи автопідбір?"}

    ConfigType -->|"Автопідбір"| AutoBuild["AutoBuildEngine: бюджет + сценарій -> лінійна згортка S(c)"]
    ConfigType -->|"Ручний вибір"| ManualPick["Вибір компонентів по 8 слотах із фільтром сумісності"]

    AutoBuild --> ValidateBuild["CompatibilityEngine (8 правил) + PowerCalculator + BalanceAnalyzer"]
    ManualPick --> ValidateBuild
    ValidateBuild --> CompatCheck{"Є критичні помилки сумісності?"}
    CompatCheck -->|"Так"| ShowErrors["Показ конфліктів і рекомендацій щодо заміни"] --> ManualPick
    CompatCheck -->|"Ні"| BuildActions{"Дія зі збіркою"}
    BuildActions -->|"Друк"| PrintSpec["Друкована A4-специфікація конфігурації ПК"]
    BuildActions -->|"Зберегти (USER)"| SaveBuild["Збереження збірки у БД"]
    BuildActions -->|"У кошик"| Cart

    Catalog -->|"Додати в кошик"| Cart["Кошик + опція «Збірка та тестування ПК»"]
    Cart --> Checkout["Оформлення замовлення (доставка, імітація оплати)"]
    Checkout --> TxStock{"Транзакція: stock достатній?"}
    TxStock -->|"Ні"| StockErr["Повернення помилки про залишок"] --> Cart
    TxStock -->|"Так"| SaveOrder["Списання stock + створення Order у PostgreSQL"]
    SaveOrder --> Invoice["Підтвердження замовлення та друк накладної (A4)"]
    Invoice --> End(["Завершення сесії"])
```

---

## 5. Деталізована блок-схема алгоритму багатокритеріального автопідбору ПК (Розділ 2.2)

```mermaid
flowchart TD
    S(["Вхід: бюджет B, сценарій U, платформа"]) --> Load["Завантажити активні товари зі stock > 0"]
    Load --> Weights["Визначити квоти бюджету b_k та ваги (w_perf, w_price, w_rating)"]
    Weights --> PickCPU["Відфільтрувати CPU (платформа, iGPU для OFFICE) та обрати max S(c)"]
    PickCPU --> PickMB["Відфільтрувати MB за cpu.socket та обрати max S(c)"]
    PickMB --> PickRAM["Відфільтрувати RAM за mb.memoryType, ramSlots, maxRamGb -> max S(c)"]
    PickRAM --> PickStorage["Обрати Storage сумісний з m2Slots / sataPorts -> max S(c)"]
    PickStorage --> NeedGPU{"Сценарій потребує дискретну GPU?"}
    NeedGPU -->|"Так"| PickGPU["Обрати GPU у межах квоти -> max S(c)"]
    NeedGPU -->|"Ні"| PickCooler
    PickGPU --> PickCooler["Обрати Cooler (сокет, maxTdpWatts >= cpu.tdpWatts) -> max S(c)"]
    PickCooler --> PickCase["Обрати Case (formFactor, maxGpuLengthMm, maxCoolerHeightMm) -> max S(c)"]
    PickCase --> CalcPSU["PowerCalculator: P_req = ceil((sum P_i + 50) * 1.3 / 50) * 50"]
    CalcPSU --> PickPSU["Обрати PSU з wattage >= P_req -> max S(c)"]
    PickPSU --> BudgetCheck{"Загальна сума <= B?"}
    BudgetCheck -->|"Ні"| Downgrade["Ітеративно знизити найдорожчий компонент понад квоту без втрати сумісності"]
    Downgrade --> CanFit{"Вдалося вкластися в B?"}
    CanFit -->|"Ні"| Fail(["Повернути повідомлення про мінімальний бюджет"])
    CanFit -->|"Так"| FinalVal
    BudgetCheck -->|"Так, залишок > 8%"| Upgrade["Апгрейд пріоритетного компонента (GPU/CPU/RAM) в межах залишку"]
    BudgetCheck -->|"Так, залишок <= 8%"| FinalVal
    Upgrade --> FinalVal["Фінальна перевірка CompatibilityEngine + BalanceAnalyzer"]
    FinalVal --> Done(["Повернути готову сумісну збірку та аналітику"])
```

---

## 6. Структурна схема веб-інтерфейсу та навігації (Розділ 2.3)

```mermaid
flowchart TD
    Home["/ Головна сторінка"]
    Catalog["/catalog Каталог комплектуючих"]
    Product["/product/:id Картка товару"]
    Compare["/compare Порівняння (до 4 товарів)"]
    Config["/configurator Конфігуратор ПК + Автопідбір"]
    Cart["/cart Кошик"]
    Checkout["/checkout Оформлення замовлення"]
    Auth["/auth Вхід / Реєстрація"]
    Profile["/profile Особистий кабінет (USER)"]
    Admin["/admin Адмін-панель (ADMIN)"]

    PrintBuild["/print/build Специфікація ПК (A4)"]
    PrintOrder["/print/order/:id Накладна / Чек (A4)"]
    PrintAdmin["/print/admin-report Звіт продажів (A4 + CSV)"]

    Home --> Catalog
    Home --> Config
    Home --> Product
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
    Home --> Auth
    Auth --> Profile
    Auth --> Admin
    Profile --> Config
    Profile --> PrintOrder
    Profile --> PrintBuild
    Admin --> PrintOrder
    Admin --> PrintAdmin
```
