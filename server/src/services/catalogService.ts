import type { Prisma } from '@prisma/client';
import type {
  ApiMeta,
  CategoryDto,
  CategoryFiltersDto,
  CategorySlug,
  ProductDetailDto,
  ProductDto,
  ReviewDto,
} from '@riglab/shared';
import { filterCompatibleProducts } from '../engines/index.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/appError.js';
import { toProductDto, toReviewDto } from '../utils/mappers.js';
import type { CreateReviewBody, ProductsQuery } from '../validators/catalogValidators.js';

const FILTERABLE_SPEC_KEYS: Record<CategorySlug, string[]> = {
  cpu: ['socket', 'cores', 'hasIntegratedGpu'],
  motherboard: ['socket', 'formFactor', 'memoryType', 'chipset'],
  gpu: ['vramGb', 'memoryType'],
  ram: ['memoryType', 'capacityGb', 'speedMhz'],
  storage: ['storageType', 'interface', 'capacityGb'],
  psu: ['wattage', 'efficiency', 'modular'],
  case: ['supportedFormFactors', 'color'],
  cooler: ['coolerType', 'supportedSockets'],
};

const COMPLEMENTARY_SLOTS: Record<CategorySlug, CategorySlug[]> = {
  cpu: ['motherboard', 'cooler'],
  motherboard: ['cpu', 'ram'],
  gpu: ['case', 'psu'],
  ram: ['motherboard'],
  storage: ['motherboard'],
  psu: ['gpu'],
  case: ['motherboard', 'gpu'],
  cooler: ['cpu', 'case'],
};

export async function listCategories(): Promise<CategoryDto[]> {
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: 'asc' },
    include: {
      _count: {
        select: {
          products: {
            where: { isActive: true },
          },
        },
      },
    },
  });

  return categories.map((cat) => ({
    id: cat.id,
    slug: cat.slug as CategorySlug,
    nameUk: cat.nameUk,
    sortOrder: cat.sortOrder,
    icon: cat.icon,
    productCount: cat._count.products,
  }));
}

function extractSpecFilters(rawQuery: Record<string, unknown>): Record<string, string[]> {
  const filters: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(rawQuery)) {
    const match = /^spec\.([a-zA-Z0-9_]+)$/.exec(key);
    if (!match?.[1]) continue;
    const specKey = match[1];
    const values = Array.isArray(value)
      ? value.map(String)
      : typeof value === 'string'
        ? value.split(',')
        : [];
    const cleaned = values.map((v) => v.trim()).filter((v) => v.length > 0);
    if (cleaned.length > 0) {
      filters[specKey] = cleaned;
    }
  }
  return filters;
}

function matchesSpecFilters(specs: Record<string, unknown>, filters: Record<string, string[]>): boolean {
  for (const [key, allowedValues] of Object.entries(filters)) {
    const actual = specs[key];
    if (actual === undefined || actual === null) {
      return false;
    }

    if (Array.isArray(actual)) {
      const normalizedActual = actual.map((v) => String(v).toLowerCase());
      const anyMatch = allowedValues.some((allowed) =>
        normalizedActual.includes(allowed.toLowerCase()),
      );
      if (!anyMatch) return false;
    } else {
      const normalizedActual = String(actual).toLowerCase();
      const anyMatch = allowedValues.some((allowed) => normalizedActual === allowed.toLowerCase());
      if (!anyMatch) return false;
    }
  }
  return true;
}

function getOrderBy(sort: ProductsQuery['sort']): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case 'price_asc':
      return [{ price: 'asc' }, { id: 'asc' }];
    case 'price_desc':
      return [{ price: 'desc' }, { id: 'asc' }];
    case 'performance':
      return [{ performanceScore: 'desc' }, { price: 'asc' }];
    case 'newest':
      return [{ createdAt: 'desc' }, { id: 'asc' }];
    case 'popular':
    default:
      return [{ reviewsCount: 'desc' }, { rating: 'desc' }, { performanceScore: 'desc' }];
  }
}

export async function listProducts(
  query: ProductsQuery,
): Promise<{ data: ProductDto[]; meta: ApiMeta }> {
  const where: Prisma.ProductWhereInput = {
    isActive: true,
  };

  if (query.category) {
    where.category = { slug: query.category };
  }

  if (query.search && query.search.length > 0) {
    where.OR = [
      { name: { contains: query.search, mode: 'insensitive' } },
      { brand: { contains: query.search, mode: 'insensitive' } },
      { sku: { contains: query.search, mode: 'insensitive' } },
    ];
  }

  if (query.brand && query.brand.length > 0) {
    const brands = query.brand
      .split(',')
      .map((b) => b.trim())
      .filter((b) => b.length > 0);
    if (brands.length === 1) {
      where.brand = { equals: brands[0], mode: 'insensitive' };
    } else if (brands.length > 1) {
      where.brand = { in: brands, mode: 'insensitive' };
    }
  }

  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    where.price = {
      ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
      ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
    };
  }

  if (query.inStock) {
    where.stock = { gt: 0 };
  }

  const specFilters = extractSpecFilters(query as Record<string, unknown>);
  const hasSpecFilters = Object.keys(specFilters).length > 0;
  const orderBy = getOrderBy(query.sort);
  const page = query.page;
  const limit = query.limit;

  if (!hasSpecFilters) {
    const [total, rows] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: { category: { select: { id: true, slug: true, nameUk: true } } },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      data: rows.map(toProductDto),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  const allMatching = await prisma.product.findMany({
    where,
    include: { category: { select: { id: true, slug: true, nameUk: true } } },
    orderBy,
  });

  const filtered = allMatching.filter((product) =>
    matchesSpecFilters(product.specs as Record<string, unknown>, specFilters),
  );
  const total = filtered.length;
  const paged = filtered.slice((page - 1) * limit, page * limit);

  return {
    data: paged.map(toProductDto),
    meta: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getCategoryFilters(categorySlug: CategorySlug): Promise<CategoryFiltersDto> {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      category: { slug: categorySlug },
    },
    select: {
      brand: true,
      price: true,
      specs: true,
    },
  });

  const brandsSet = new Set<string>();
  let minPrice = Infinity;
  let maxPrice = 0;

  const specKeys = FILTERABLE_SPEC_KEYS[categorySlug];
  const optionSets: Record<string, Set<string | number | boolean>> = {};
  for (const key of specKeys) {
    optionSets[key] = new Set<string | number | boolean>();
  }

  for (const product of products) {
    brandsSet.add(product.brand);
    if (product.price < minPrice) minPrice = product.price;
    if (product.price > maxPrice) maxPrice = product.price;

    const specsObj = product.specs as Record<string, unknown>;
    for (const key of specKeys) {
      const value = specsObj[key];
      const bucket = optionSets[key];
      if (!bucket || value === undefined || value === null) continue;

      if (Array.isArray(value)) {
        for (const item of value) {
          if (typeof item === 'string' || typeof item === 'number' || typeof item === 'boolean') {
            bucket.add(item);
          }
        }
      } else if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        bucket.add(value);
      }
    }
  }

  const specOptions: Record<string, (string | number | boolean)[]> = {};
  for (const key of specKeys) {
    const arr = Array.from(optionSets[key] ?? []);
    arr.sort((a, b) => {
      if (typeof a === 'number' && typeof b === 'number') return a - b;
      return String(a).localeCompare(String(b));
    });
    specOptions[key] = arr;
  }

  return {
    categorySlug,
    brands: Array.from(brandsSet).sort((a, b) => a.localeCompare(b)),
    priceRange: {
      min: Number.isFinite(minPrice) ? minPrice : 0,
      max: maxPrice,
    },
    specOptions,
  };
}

export async function getProductById(productId: string): Promise<ProductDetailDto> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      category: { select: { id: true, slug: true, nameUk: true } },
      reviews: {
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
      },
    },
  });

  if (!product) {
    throw AppError.notFound('Товар не знайдено.');
  }

  const dto = toProductDto(product);
  const complementarySlugs = COMPLEMENTARY_SLOTS[dto.categorySlug] ?? [];

  const candidateRecords = await prisma.product.findMany({
    where: {
      isActive: true,
      stock: { gt: 0 },
      category: { slug: { in: complementarySlugs } },
    },
    include: { category: { select: { id: true, slug: true, nameUk: true } } },
    orderBy: [{ performanceScore: 'desc' }, { price: 'asc' }],
  });

  const compatibleProducts: ProductDto[] = [];
  for (const targetSlug of complementarySlugs) {
    const slotCandidates = candidateRecords
      .filter((c) => c.category.slug === targetSlug)
      .map(toProductDto);
    const matches = filterCompatibleProducts(targetSlug, slotCandidates, {
      [dto.categorySlug]: dto,
    });
    compatibleProducts.push(...matches.slice(0, 2));
  }

  return {
    ...dto,
    reviews: product.reviews.map(toReviewDto),
    compatibleProducts: compatibleProducts.slice(0, 4),
  };
}

export async function upsertProductReview(
  productId: string,
  userId: string,
  input: CreateReviewBody,
): Promise<ReviewDto> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true },
  });

  if (!product) {
    throw AppError.notFound('Товар не знайдено.');
  }

  return prisma.$transaction(async (tx) => {
    const review = await tx.review.upsert({
      where: {
        productId_userId: {
          productId,
          userId,
        },
      },
      update: {
        rating: input.rating,
        comment: input.comment,
      },
      create: {
        productId,
        userId,
        rating: input.rating,
        comment: input.comment,
      },
      include: {
        user: { select: { name: true } },
      },
    });

    const agg = await tx.review.aggregate({
      where: { productId },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await tx.product.update({
      where: { id: productId },
      data: {
        rating: Number((agg._avg.rating ?? 0).toFixed(2)),
        reviewsCount: agg._count.rating,
      },
    });

    return toReviewDto(review);
  });
}
