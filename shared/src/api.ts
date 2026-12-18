import type {
  AutoBuildPurpose,
  BuildPurpose,
  CategorySlug,
  DeliveryMethod,
  OrderStatus,
  PaymentMethod,
  PlatformPreference,
  UserRole,
} from './constants.js';
import type { ProductSpecs } from './specs.js';

export interface ApiMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T> {
  data: T;
  meta?: ApiMeta;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiErrorResponse {
  error: ApiErrorBody;
}

export interface HealthCheckDto {
  status: 'ok';
  service: string;
  timestamp: string;
  uptimeSeconds: number;
}

export interface UserDto {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: UserRole;
  createdAt: string;
}

export interface AuthResponseDto {
  token: string;
  user: UserDto;
}

export interface CategoryDto {
  id: string;
  slug: CategorySlug;
  nameUk: string;
  sortOrder: number;
  icon: string;
  productCount?: number;
}

export interface ProductDto {
  id: string;
  sku: string;
  name: string;
  brand: string;
  categoryId: string;
  categorySlug: CategorySlug;
  categoryNameUk: string;
  price: number;
  stock: number;
  tdpWatts: number;
  performanceScore: number;
  rating: number;
  reviewsCount: number;
  imageUrl: string;
  description: string;
  specs: ProductSpecs;
  isActive: boolean;
  createdAt: string;
}

export interface ReviewDto {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ProductDetailDto extends ProductDto {
  reviews: ReviewDto[];
  compatibleProducts: ProductDto[];
}

export interface CategoryFiltersDto {
  categorySlug: CategorySlug;
  brands: string[];
  priceRange: {
    min: number;
    max: number;
  };
  specOptions: Record<string, (string | number | boolean)[]>;
}

export type CompatibilitySeverity = 'ERROR' | 'WARNING';
export type CompatibilityStatus = 'COMPATIBLE' | 'WARNING' | 'INCOMPATIBLE';
export type CompatibilityRuleCode =
  | 'R1'
  | 'R2'
  | 'R3'
  | 'R4'
  | 'R5'
  | 'R6'
  | 'R7'
  | 'R8'
  | 'R8_IGPU';

export interface CompatibilityIssueDto {
  ruleCode: CompatibilityRuleCode;
  severity: CompatibilitySeverity;
  slots: CategorySlug[];
  message: string;
  recommendation: string;
}

export interface PowerSummaryDto {
  totalWatts: number;
  baseWatts: number;
  recommendedPsuWatts: number;
  selectedPsuWatts: number | null;
  loadPercent: number | null;
  breakdown: Partial<Record<CategorySlug, number>>;
}

export type BalanceStatus = 'BALANCED' | 'SLIGHT_BOTTLENECK' | 'BOTTLENECK' | 'INCOMPLETE';

export interface BalanceAnalysisDto {
  status: BalanceStatus;
  cpuScore: number | null;
  gpuScore: number | null;
  deltaPercent: number | null;
  bottleneckComponent: 'cpu' | 'gpu' | null;
  message: string;
}

export interface BuildValidationResultDto {
  status: CompatibilityStatus;
  isCompatible: boolean;
  issues: CompatibilityIssueDto[];
  power: PowerSummaryDto;
  balance: BalanceAnalysisDto;
  totalPrice: number;
}

export type BuildSlotsInput = Partial<Record<CategorySlug, string>>;

export interface CompatibleCandidateDto {
  product: ProductDto;
  isCompatible: boolean;
  issues: CompatibilityIssueDto[];
}

export interface AutoBuildRequestDto {
  budget: number;
  purpose: AutoBuildPurpose;
  platform?: PlatformPreference;
}

export interface AutoBuildResultDto {
  purpose: AutoBuildPurpose;
  requestedBudget: number;
  totalPrice: number;
  remainingBudget: number;
  overallScore: number;
  explanation: string;
  slots: Partial<Record<CategorySlug, ProductDto>>;
  validation: BuildValidationResultDto;
}

export interface SavedBuildItemDto {
  id: string;
  slot: CategorySlug;
  quantity: number;
  product: ProductDto;
}

export interface SavedBuildDto {
  id: string;
  name: string;
  purpose: BuildPurpose;
  totalPrice: number;
  estimatedWattage: number;
  isCompatible: boolean;
  createdAt: string;
  updatedAt: string;
  items: SavedBuildItemDto[];
}

export interface OrderItemDto {
  id: string;
  productId: string;
  productNameSnapshot: string;
  skuSnapshot: string;
  unitPrice: number;
  quantity: number;
}

export interface OrderDto {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string;
  paymentMethod: PaymentMethod;
  includeAssembly: boolean;
  assemblyFee: number;
  subtotal: number;
  totalAmount: number;
  status: OrderStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemDto[];
  guestAccessToken?: string;
}

export interface CreateOrderRequestDto {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryMethod: DeliveryMethod;
  deliveryAddress: string;
  paymentMethod: PaymentMethod;
  includeAssembly: boolean;
  notes?: string;
  items: {
    productId: string;
    quantity: number;
  }[];
}

export interface AdminAnalyticsDto {
  period: {
    from: string;
    to: string;
  };
  kpi: {
    totalRevenue: number;
    ordersCount: number;
    averageOrderValue: number;
    lowStockCount: number;
  };
  salesByDate: {
    date: string;
    revenue: number;
    orders: number;
  }[];
  revenueByCategory: {
    categorySlug: CategorySlug;
    categoryNameUk: string;
    revenue: number;
    unitsSold: number;
  }[];
  topProducts: {
    productId: string;
    sku: string;
    name: string;
    unitsSold: number;
    revenue: number;
  }[];
  lowStockProducts: {
    id: string;
    sku: string;
    name: string;
    categoryNameUk: string;
    stock: number;
    price: number;
  }[];
}
