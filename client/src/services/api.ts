import type {
  AdminAnalyticsDto,
  ApiErrorResponse,
  ApiMeta,
  AuthResponseDto,
  AutoBuildRequestDto,
  AutoBuildResultDto,
  BuildPurpose,
  BuildSlotsInput,
  BuildValidationResultDto,
  CategoryDto,
  CategoryFiltersDto,
  CategorySlug,
  CompatibleCandidateDto,
  CreateOrderRequestDto,
  OrderDto,
  OrderStatus,
  ProductDetailDto,
  ProductDto,
  ReviewDto,
  SavedBuildDto,
  UserDto,
} from '@riglab/shared';
import { ApiClientError, apiRequest, extractErrorMessage } from './apiClient';

function toQueryString(params: Record<string, string | number | boolean | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim().length > 0) {
      sp.set(key, String(value));
    }
  }
  const qs = sp.toString();
  return qs.length > 0 ? `?${qs}` : '';
}

export const authApi = {
  register: (payload: { name: string; email: string; password: string; phone?: string }) =>
    apiRequest<AuthResponseDto>('/auth/register', { method: 'POST', body: payload }),

  login: (payload: { email: string; password: string }) =>
    apiRequest<AuthResponseDto>('/auth/login', { method: 'POST', body: payload }),

  me: (token: string) => apiRequest<UserDto>('/auth/me', { token }),
};

export interface CatalogQueryParams {
  category?: CategorySlug;
  search?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sort?: 'popular' | 'price_asc' | 'price_desc' | 'performance' | 'newest';
  page?: number;
  limit?: number;
  specs?: Record<string, string>;
}

export const catalogApi = {
  getCategories: () => apiRequest<CategoryDto[]>('/categories'),

  getProducts: (params: CatalogQueryParams = {}): Promise<{ data: ProductDto[]; meta?: ApiMeta }> => {
    const flat: Record<string, string | number | boolean | undefined> = {
      category: params.category,
      search: params.search,
      brand: params.brand,
      minPrice: params.minPrice,
      maxPrice: params.maxPrice,
      inStock: params.inStock ? 'true' : undefined,
      sort: params.sort,
      page: params.page,
      limit: params.limit,
    };
    if (params.specs) {
      for (const [k, v] of Object.entries(params.specs)) {
        if (v.trim().length > 0) {
          flat[`spec.${k}`] = v;
        }
      }
    }
    return apiRequest<ProductDto[]>(`/products${toQueryString(flat)}`);
  },

  getCategoryFilters: (categorySlug: CategorySlug) =>
    apiRequest<CategoryFiltersDto>(`/products/filters/${categorySlug}`),

  getProductById: (id: string) => apiRequest<ProductDetailDto>(`/products/${id}`),

  createReview: (productId: string, payload: { rating: number; comment: string }, token: string) =>
    apiRequest<ReviewDto>(`/products/${productId}/reviews`, {
      method: 'POST',
      body: payload,
      token,
    }),
};

export const configuratorApi = {
  validate: (slots: BuildSlotsInput) =>
    apiRequest<BuildValidationResultDto>('/configurator/validate', {
      method: 'POST',
      body: { slots },
    }),

  getCompatible: (payload: {
    targetSlot: CategorySlug;
    currentSlots: BuildSlotsInput;
    onlyCompatible?: boolean;
    search?: string;
  }) =>
    apiRequest<CompatibleCandidateDto[]>('/configurator/compatible', {
      method: 'POST',
      body: payload,
    }),

  autoBuild: (payload: AutoBuildRequestDto) =>
    apiRequest<AutoBuildResultDto>('/configurator/auto-build', {
      method: 'POST',
      body: payload,
    }),
};

export const buildsApi = {
  listMine: (token: string) => apiRequest<SavedBuildDto[]>('/builds', { token }),

  getById: (id: string, token: string) => apiRequest<SavedBuildDto>(`/builds/${id}`, { token }),

  create: (
    payload: { name: string; purpose: BuildPurpose; slots: BuildSlotsInput },
    token: string,
  ) => apiRequest<SavedBuildDto>('/builds', { method: 'POST', body: payload, token }),

  remove: (id: string, token: string) =>
    apiRequest<{ id: string; deleted: boolean }>(`/builds/${id}`, { method: 'DELETE', token }),
};

export const ordersApi = {
  create: (payload: CreateOrderRequestDto, token?: string | null) =>
    apiRequest<OrderDto>('/orders', { method: 'POST', body: payload, token }),

  listMine: (token: string) => apiRequest<OrderDto[]>('/orders/my', { token }),

  getById: (id: string, options?: { token?: string | null; guestToken?: string | null }) => {
    const qs = options?.guestToken ? `?token=${encodeURIComponent(options.guestToken)}` : '';
    return apiRequest<OrderDto>(`/orders/${id}${qs}`, { token: options?.token });
  },
};

export const adminApi = {
  getAnalytics: (token: string, range?: { from?: string; to?: string }) =>
    apiRequest<AdminAnalyticsDto>(`/admin/analytics${toQueryString(range ?? {})}`, { token }),

  listProducts: (token: string, params?: { category?: CategorySlug; search?: string }) =>
    apiRequest<ProductDto[]>(`/admin/products${toQueryString(params ?? {})}`, { token }),

  createProduct: (payload: Record<string, unknown>, token: string) =>
    apiRequest<ProductDto>('/admin/products', { method: 'POST', body: payload, token }),

  updateProduct: (id: string, payload: Record<string, unknown>, token: string) =>
    apiRequest<ProductDto>(`/admin/products/${id}`, { method: 'PATCH', body: payload, token }),

  deleteProduct: (id: string, token: string) =>
    apiRequest<{ id: string; deleted: boolean; softDeleted: boolean }>(`/admin/products/${id}`, {
      method: 'DELETE',
      token,
    }),

  listOrders: (token: string, params?: { status?: OrderStatus; search?: string }) =>
    apiRequest<OrderDto[]>(`/admin/orders${toQueryString(params ?? {})}`, { token }),

  updateOrderStatus: (id: string, status: OrderStatus, token: string) =>
    apiRequest<OrderDto>(`/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: { status },
      token,
    }),

  downloadSalesCsv: async (token: string, range?: { from?: string; to?: string }) => {
    const response = await fetch(`/api/admin/reports/sales.csv${toQueryString(range ?? {})}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as ApiErrorResponse | null;
      const errorBody = payload && 'error' in payload ? payload.error : null;
      const code = errorBody?.code ?? 'HTTP_ERROR';
      const message = extractErrorMessage(
        errorBody?.message ?? 'Не вдалося сформувати CSV-звіт',
        code,
        errorBody?.details,
      );
      throw new ApiClientError(response.status, code, message, errorBody?.details);
    }
    return response.blob();
  },
};
