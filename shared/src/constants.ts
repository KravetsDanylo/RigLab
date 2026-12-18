export const CATEGORY_SLUGS = [
  'cpu',
  'motherboard',
  'gpu',
  'ram',
  'storage',
  'psu',
  'case',
  'cooler',
] as const;

export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export const CATEGORY_LABELS_UK: Record<CategorySlug, string> = {
  cpu: 'Процесори',
  motherboard: 'Материнські плати',
  gpu: 'Відеокарти',
  ram: 'Оперативна пам’ять',
  storage: 'Накопичувачі',
  psu: 'Блоки живлення',
  case: 'Корпуси',
  cooler: 'Охолодження процесора',
};

export const USER_ROLES = ['USER', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ORDER_STATUSES = [
  'NEW',
  'CONFIRMED',
  'ASSEMBLING',
  'SHIPPED',
  'COMPLETED',
  'CANCELLED',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS_UK: Record<OrderStatus, string> = {
  NEW: 'Нове',
  CONFIRMED: 'Підтверджено',
  ASSEMBLING: 'Збирається',
  SHIPPED: 'Відправлено',
  COMPLETED: 'Виконано',
  CANCELLED: 'Скасовано',
};

export const AUTO_BUILD_PURPOSES = ['GAMING', 'WORKSTATION', 'OFFICE'] as const;
export type AutoBuildPurpose = (typeof AUTO_BUILD_PURPOSES)[number];

export const BUILD_PURPOSES = ['GAMING', 'WORKSTATION', 'OFFICE', 'CUSTOM'] as const;
export type BuildPurpose = (typeof BUILD_PURPOSES)[number];

export const BUILD_PURPOSE_LABELS_UK: Record<BuildPurpose, string> = {
  GAMING: 'Ігровий ПК',
  WORKSTATION: 'Робоча станція',
  OFFICE: 'Офіс та навчання',
  CUSTOM: 'Користувацька збірка',
};

export const PLATFORM_PREFERENCES = ['ANY', 'AMD', 'INTEL'] as const;
export type PlatformPreference = (typeof PLATFORM_PREFERENCES)[number];

export const DELIVERY_METHODS = ['NOVA_POSHTA', 'COURIER', 'PICKUP'] as const;
export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];

export const DELIVERY_METHOD_LABELS_UK: Record<DeliveryMethod, string> = {
  NOVA_POSHTA: 'Нова Пошта (відділення)',
  COURIER: 'Кур’єр по місту',
  PICKUP: 'Самовивіз із магазину (Львів)',
};

export const PAYMENT_METHODS = ['CARD_DEMO', 'COD', 'BANK_TRANSFER'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS_UK: Record<PaymentMethod, string> = {
  CARD_DEMO: 'Оплата карткою онлайн (демо)',
  COD: 'Післяплата при отриманні',
  BANK_TRANSFER: 'Безготівковий розрахунок',
};

export const ASSEMBLY_FEE_UAH = 1500;
export const LOW_STOCK_THRESHOLD = 3;
export const PSU_BASE_WATTS = 50;
export const PSU_RESERVE_FACTOR = 1.3;
export const MAX_COMPARE_ITEMS = 4;
