import { z } from 'zod';
import { CATEGORY_SLUGS } from '@riglab/shared';

export const categorySlugParamSchema = z.object({
  categorySlug: z.enum(CATEGORY_SLUGS, {
    errorMap: () => ({ message: 'Невідома категорія комплектуючих' }),
  }),
});

export const productIdParamSchema = z.object({
  id: z.string().min(1, 'Некоректний ідентифікатор товару'),
});

export const productsQuerySchema = z
  .object({
    category: z.enum(CATEGORY_SLUGS).optional(),
    search: z.string().trim().max(120).optional(),
    brand: z.string().trim().max(200).optional(),
    minPrice: z.coerce.number().int().min(0).optional(),
    maxPrice: z.coerce.number().int().min(0).optional(),
    inStock: z
      .enum(['true', 'false'])
      .transform((val) => val === 'true')
      .optional(),
    sort: z
      .enum(['popular', 'price_asc', 'price_desc', 'performance', 'newest'])
      .default('popular'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(12),
  })
  .passthrough();

export const createReviewBodySchema = z.object({
  rating: z
    .number({ required_error: 'Оберіть оцінку від 1 до 5' })
    .int('Оцінка має бути цілим числом')
    .min(1, 'Мінімальна оцінка — 1')
    .max(5, 'Максимальна оцінка — 5'),
  comment: z
    .string({ required_error: 'Напишіть текст відгуку' })
    .trim()
    .min(3, 'Відгук має містити щонайменше 3 символи')
    .max(1000, 'Відгук занадто довгий (максимум 1000 символів)'),
});

export type ProductsQuery = z.infer<typeof productsQuerySchema>;
export type CreateReviewBody = z.infer<typeof createReviewBodySchema>;
