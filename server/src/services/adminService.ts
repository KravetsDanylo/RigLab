import { OrderStatus, Prisma } from '@prisma/client';
import {
  LOW_STOCK_THRESHOLD,
  ORDER_STATUS_LABELS_UK,
  type AdminAnalyticsDto,
  type CategorySlug,
  type OrderDto,
  type OrderStatus as SharedOrderStatus,
  type ProductDto,
} from '@riglab/shared';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/appError.js';
import { toOrderDto, toProductDto } from '../utils/mappers.js';
import type {
  AdminCreateProductBody,
  AdminOrdersQuery,
  AdminProductsQuery,
  AdminUpdateOrderStatusBody,
  AdminUpdateProductBody,
  AnalyticsQuery,
} from '../validators/adminValidators.js';
import { parseProductSpecs } from '../validators/specs.js';

function resolveDateRange(query: AnalyticsQuery): { fromDate: Date; toDate: Date; fromStr: string; toStr: string } {
  const now = new Date();
  const defaultTo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999));
  const defaultFrom = new Date(defaultTo.getTime() - 29 * 24 * 60 * 60 * 1000);
  defaultFrom.setUTCHours(0, 0, 0, 0);

  const fromDate = query.from ? new Date(`${query.from}T00:00:00.000Z`) : defaultFrom;
  const toDate = query.to ? new Date(`${query.to}T23:59:59.999Z`) : defaultTo;

  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
    throw AppError.badRequest('Вказано некоректну дату періоду.');
  }

  if (fromDate > toDate) {
    throw AppError.badRequest('Дата початку періоду не може бути пізнішою за дату завершення.');
  }

  return {
    fromDate,
    toDate,
    fromStr: fromDate.toISOString().slice(0, 10),
    toStr: toDate.toISOString().slice(0, 10),
  };
}

export async function getAnalytics(query: AnalyticsQuery): Promise<AdminAnalyticsDto> {
  const { fromDate, toDate, fromStr, toStr } = resolveDateRange(query);

  const [orders, lowStockRows] = await Promise.all([
    prisma.order.findMany({
      where: {
        createdAt: { gte: fromDate, lte: toDate },
        status: { not: OrderStatus.CANCELLED },
      },
      include: {
        items: {
          include: {
            product: {
              include: { category: { select: { slug: true, nameUk: true } } },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.product.findMany({
      where: {
        isActive: true,
        stock: { lte: LOW_STOCK_THRESHOLD },
      },
      include: { category: { select: { nameUk: true } } },
      orderBy: [{ stock: 'asc' }, { name: 'asc' }],
    }),
  ]);

  let totalRevenue = 0;
  const salesByDateMap = new Map<string, { revenue: number; orders: number }>();
  const revenueByCatMap = new Map<
    CategorySlug,
    { categorySlug: CategorySlug; categoryNameUk: string; revenue: number; unitsSold: number }
  >();
  const topProdMap = new Map<
    string,
    { productId: string; sku: string; name: string; unitsSold: number; revenue: number }
  >();

  for (const order of orders) {
    totalRevenue += order.totalAmount;
    const dateKey = order.createdAt.toISOString().slice(0, 10);
    const dayEntry = salesByDateMap.get(dateKey) ?? { revenue: 0, orders: 0 };
    dayEntry.revenue += order.totalAmount;
    dayEntry.orders += 1;
    salesByDateMap.set(dateKey, dayEntry);

    for (const item of order.items) {
      const lineRevenue = item.unitPrice * item.quantity;
      const catSlug = item.product.category.slug as CategorySlug;
      const catNameUk = item.product.category.nameUk;

      const catEntry = revenueByCatMap.get(catSlug) ?? {
        categorySlug: catSlug,
        categoryNameUk: catNameUk,
        revenue: 0,
        unitsSold: 0,
      };
      catEntry.revenue += lineRevenue;
      catEntry.unitsSold += item.quantity;
      revenueByCatMap.set(catSlug, catEntry);

      const prodEntry = topProdMap.get(item.productId) ?? {
        productId: item.productId,
        sku: item.skuSnapshot,
        name: item.productNameSnapshot,
        unitsSold: 0,
        revenue: 0,
      };
      prodEntry.unitsSold += item.quantity;
      prodEntry.revenue += lineRevenue;
      topProdMap.set(item.productId, prodEntry);
    }
  }

  const ordersCount = orders.length;
  const averageOrderValue = ordersCount > 0 ? Math.round(totalRevenue / ordersCount) : 0;

  return {
    period: { from: fromStr, to: toStr },
    kpi: {
      totalRevenue,
      ordersCount,
      averageOrderValue,
      lowStockCount: lowStockRows.length,
    },
    salesByDate: Array.from(salesByDateMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, stats]) => ({ date, ...stats })),
    revenueByCategory: Array.from(revenueByCatMap.values()).sort((a, b) => b.revenue - a.revenue),
    topProducts: Array.from(topProdMap.values())
      .sort((a, b) => b.revenue - a.revenue || b.unitsSold - a.unitsSold)
      .slice(0, 5),
    lowStockProducts: lowStockRows.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      categoryNameUk: p.category.nameUk,
      stock: p.stock,
      price: p.price,
    })),
  };
}

function escapeCsvCell(value: string | number): string {
  let str = String(value);
  // Prevent CSV / Excel formula injection while preserving standard phone numbers (+380...)
  if (
    typeof value === 'string' &&
    (/^[=@\t\r]/.test(str) || (/^[+-]/.test(str) && !/^\+\d[\d\s()-]+$/.test(str)))
  ) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function generateSalesCsv(query: AnalyticsQuery): Promise<string> {
  const { fromDate, toDate } = resolveDateRange(query);

  const orders = await prisma.order.findMany({
    where: {
      createdAt: { gte: fromDate, lte: toDate },
    },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });

  const headers = [
    'Номер замовлення',
    'Дата',
    'Клієнт',
    'Email',
    'Телефон',
    'Статус',
    'Кількість позицій',
    'Збірка ПК (₴)',
    'Сума (₴)',
  ];

  const lines = [headers.map(escapeCsvCell).join(',')];

  for (const order of orders) {
    const itemsTotalQty = order.items.reduce((sum, item) => sum + item.quantity, 0);
    const statusLabel = ORDER_STATUS_LABELS_UK[order.status as SharedOrderStatus] ?? order.status;
    lines.push(
      [
        order.orderNumber,
        order.createdAt.toISOString().slice(0, 10),
        order.customerName,
        order.customerEmail,
        order.customerPhone,
        statusLabel,
        itemsTotalQty,
        order.assemblyFee,
        order.totalAmount,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }

  return `\uFEFF${lines.join('\r\n')}`;
}

export async function listAdminProducts(query: AdminProductsQuery): Promise<ProductDto[]> {
  const where: Prisma.ProductWhereInput = {
    ...(query.includeInactive ? {} : { isActive: true }),
    ...(query.category ? { category: { slug: query.category } } : {}),
    ...(query.search && query.search.length > 0
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { brand: { contains: query.search, mode: 'insensitive' } },
            { sku: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const rows = await prisma.product.findMany({
    where,
    include: { category: { select: { id: true, slug: true, nameUk: true } } },
    orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
  });

  return rows.map(toProductDto);
}

export async function createAdminProduct(input: AdminCreateProductBody): Promise<ProductDto> {
  const [category, existingSku] = await Promise.all([
    prisma.category.findUnique({ where: { slug: input.categorySlug } }),
    prisma.product.findUnique({ where: { sku: input.sku }, select: { id: true } }),
  ]);

  if (!category) {
    throw AppError.badRequest(`Категорію «${input.categorySlug}» не знайдено.`);
  }
  if (existingSku) {
    throw AppError.conflict(
      `Товар із SKU «${input.sku}» вже існує.`,
      undefined,
      'SKU_ALREADY_EXISTS',
    );
  }

  const validatedSpecs = parseProductSpecs(input.categorySlug, input.specs);

  const created = await prisma.product.create({
    data: {
      sku: input.sku,
      name: input.name,
      brand: input.brand,
      categoryId: category.id,
      price: input.price,
      stock: input.stock,
      tdpWatts: input.tdpWatts,
      performanceScore: input.performanceScore,
      imageUrl: input.imageUrl,
      description: input.description,
      specs: validatedSpecs as unknown as Prisma.InputJsonValue,
      isActive: input.isActive,
    },
    include: { category: { select: { id: true, slug: true, nameUk: true } } },
  });

  return toProductDto(created);
}

export async function updateAdminProduct(
  productId: string,
  input: AdminUpdateProductBody,
): Promise<ProductDto> {
  const existing = await prisma.product.findUnique({
    where: { id: productId },
    include: { category: { select: { id: true, slug: true, nameUk: true } } },
  });

  if (!existing) {
    throw AppError.notFound('Товар не знайдено.');
  }

  if (input.sku && input.sku !== existing.sku) {
    const skuTaken = await prisma.product.findUnique({
      where: { sku: input.sku },
      select: { id: true },
    });
    if (skuTaken) {
      throw AppError.conflict(`SKU «${input.sku}» вже використовується іншим товаром.`, undefined, 'SKU_ALREADY_EXISTS');
    }
  }

  let targetCategoryId = existing.categoryId;
  let targetCategorySlug = existing.category.slug as CategorySlug;

  if (input.categorySlug && input.categorySlug !== targetCategorySlug) {
    const nextCategory = await prisma.category.findUnique({
      where: { slug: input.categorySlug },
    });
    if (!nextCategory) {
      throw AppError.badRequest(`Категорію «${input.categorySlug}» не знайдено.`);
    }
    targetCategoryId = nextCategory.id;
    targetCategorySlug = input.categorySlug;
  }

  let nextSpecs: Prisma.InputJsonValue | undefined;
  if (input.specs !== undefined || input.categorySlug !== undefined) {
    const candidateSpecs = input.specs ?? existing.specs;
    const validated = parseProductSpecs(targetCategorySlug, candidateSpecs);
    nextSpecs = validated as unknown as Prisma.InputJsonValue;
  }

  const updated = await prisma.product.update({
    where: { id: productId },
    data: {
      ...(input.sku !== undefined ? { sku: input.sku } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.brand !== undefined ? { brand: input.brand } : {}),
      ...(input.categorySlug !== undefined ? { categoryId: targetCategoryId } : {}),
      ...(input.price !== undefined ? { price: input.price } : {}),
      ...(input.stock !== undefined ? { stock: input.stock } : {}),
      ...(input.tdpWatts !== undefined ? { tdpWatts: input.tdpWatts } : {}),
      ...(input.performanceScore !== undefined ? { performanceScore: input.performanceScore } : {}),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(nextSpecs !== undefined ? { specs: nextSpecs } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
    include: { category: { select: { id: true, slug: true, nameUk: true } } },
  });

  return toProductDto(updated);
}

export async function deleteAdminProduct(
  productId: string,
): Promise<{ id: string; deleted: boolean; softDeleted: boolean }> {
  const existing = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      _count: {
        select: {
          orderItems: true,
          savedBuildItems: true,
        },
      },
    },
  });

  if (!existing) {
    throw AppError.notFound('Товар не знайдено.');
  }

  const hasReferences = existing._count.orderItems > 0 || existing._count.savedBuildItems > 0;

  if (hasReferences) {
    await prisma.product.update({
      where: { id: productId },
      data: { isActive: false },
    });
    return { id: productId, deleted: true, softDeleted: true };
  }

  await prisma.product.delete({ where: { id: productId } });
  return { id: productId, deleted: true, softDeleted: false };
}

export async function listAdminOrders(query: AdminOrdersQuery): Promise<OrderDto[]> {
  const where: Prisma.OrderWhereInput = {
    ...(query.status ? { status: query.status as OrderStatus } : {}),
    ...(query.search && query.search.length > 0
      ? {
          OR: [
            { orderNumber: { contains: query.search, mode: 'insensitive' } },
            { customerName: { contains: query.search, mode: 'insensitive' } },
            { customerEmail: { contains: query.search, mode: 'insensitive' } },
            { customerPhone: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const orders = await prisma.order.findMany({
    where,
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });

  return orders.map((order) => toOrderDto(order));
}

export async function updateAdminOrderStatus(
  orderId: string,
  input: AdminUpdateOrderStatusBody,
): Promise<OrderDto> {
  const nextStatus = input.status as OrderStatus;

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!existing) {
      throw AppError.notFound('Замовлення не знайдено.');
    }

    if (existing.status === OrderStatus.CANCELLED && nextStatus !== OrderStatus.CANCELLED) {
      throw AppError.badRequest(
        'Скасоване замовлення не можна повернути в роботу, оскільки залишки вже повернуто на склад.',
        undefined,
        'ORDER_ALREADY_CANCELLED',
      );
    }

    // Restore product stock transactionally when transitioning to CANCELLED
    if (existing.status !== OrderStatus.CANCELLED && nextStatus === OrderStatus.CANCELLED) {
      for (const item of existing.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { increment: item.quantity },
          },
        });
      }
    }

    return tx.order.update({
      where: { id: orderId },
      data: { status: nextStatus },
      include: { items: true },
    });
  });

  return toOrderDto(updated);
}
