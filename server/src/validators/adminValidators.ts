import { z } from 'zod';
import { CATEGORY_SLUGS, ORDER_STATUSES } from '@riglab/shared';

function isValidIsoCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    !Number.isNaN(date.getTime()) &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const analyticsQuerySchema = z.object({
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Дата "від" має бути у форматі YYYY-MM-DD')
    .refine(isValidIsoCalendarDate, 'Вкажіть коректну календарну дату початку періоду')
    .optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Дата "до" має бути у форматі YYYY-MM-DD')
    .refine(isValidIsoCalendarDate, 'Вкажіть коректну календарну дату завершення періоду')
    .optional(),
});

export const adminProductsQuerySchema = z.object({
  category: z.enum(CATEGORY_SLUGS).optional(),
  search: z.string().trim().max(120).optional(),
  includeInactive: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .default('true'),
});

const safeImageUrlSchema = z
  .string()
  .trim()
  .min(1, 'Вкажіть шлях до локального зображення')
  .max(300)
  .refine(
    (val) => /^\/images\/[a-zA-Z0-9._/-]+$/.test(val) && !val.includes('..'),
    'Шлях зображення має починатися з /images/ без відносних переходів',
  );

export const adminCreateProductBodySchema = z.object({
  sku: z.string().trim().min(3, 'Вкажіть унікальний SKU (від 3 символів)').max(40),
  name: z.string().trim().min(3, 'Вкажіть назву товару').max(160),
  brand: z.string().trim().min(2, 'Вкажіть виробника').max(80),
  categorySlug: z.enum(CATEGORY_SLUGS, {
    errorMap: () => ({ message: 'Оберіть коректну категорію' }),
  }),
  price: z.number().int().positive('Ціна має бути додатною'),
  stock: z.number().int().min(0, 'Залишок не може бути від’ємним'),
  tdpWatts: z.number().int().min(0).max(1500).default(0),
  performanceScore: z.number().int().min(1).max(100),
  imageUrl: safeImageUrlSchema.default('/images/cpu-amd.jpg'),
  description: z.string().trim().min(5, 'Додайте опис товару').max(2000),
  specs: z.record(z.unknown()),
  isActive: z.boolean().default(true),
});

export const adminUpdateProductBodySchema = z.object({
  sku: z.string().trim().min(3).max(40).optional(),
  name: z.string().trim().min(3).max(160).optional(),
  brand: z.string().trim().min(2).max(80).optional(),
  categorySlug: z.enum(CATEGORY_SLUGS).optional(),
  price: z.number().int().positive('Ціна має бути додатною').optional(),
  stock: z.number().int().min(0, 'Залишок не може бути від’ємним').optional(),
  tdpWatts: z.number().int().min(0).max(1500).optional(),
  performanceScore: z.number().int().min(1).max(100).optional(),
  imageUrl: safeImageUrlSchema.optional(),
  description: z.string().trim().min(5).max(2000).optional(),
  specs: z.record(z.unknown()).optional(),
  isActive: z.boolean().optional(),
});

export const adminOrdersQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  search: z.string().trim().max(120).optional(),
});

export const adminUpdateOrderStatusBodySchema = z.object({
  status: z.enum(ORDER_STATUSES, {
    errorMap: () => ({ message: 'Некоректний статус замовлення' }),
  }),
});

export const adminEntityIdParamSchema = z.object({
  id: z.string().min(1, 'Некоректний ідентифікатор запису'),
});

export type AnalyticsQuery = z.infer<typeof analyticsQuerySchema>;
export type AdminProductsQuery = z.infer<typeof adminProductsQuerySchema>;
export type AdminCreateProductBody = z.infer<typeof adminCreateProductBodySchema>;
export type AdminUpdateProductBody = z.infer<typeof adminUpdateProductBodySchema>;
export type AdminOrdersQuery = z.infer<typeof adminOrdersQuerySchema>;
export type AdminUpdateOrderStatusBody = z.infer<typeof adminUpdateOrderStatusBodySchema>;
