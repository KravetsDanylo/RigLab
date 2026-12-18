import { z } from 'zod';
import {
  AUTO_BUILD_PURPOSES,
  BUILD_PURPOSES,
  CATEGORY_SLUGS,
  PLATFORM_PREFERENCES,
} from '@riglab/shared';

export const buildSlotsSchema = z
  .object({
    cpu: z.string().min(1).optional(),
    motherboard: z.string().min(1).optional(),
    gpu: z.string().min(1).optional(),
    ram: z.string().min(1).optional(),
    storage: z.string().min(1).optional(),
    psu: z.string().min(1).optional(),
    case: z.string().min(1).optional(),
    cooler: z.string().min(1).optional(),
  })
  .strict();

export const validateBuildBodySchema = z.object({
  slots: buildSlotsSchema,
});

export const compatibleProductsBodySchema = z.object({
  targetSlot: z.enum(CATEGORY_SLUGS, {
    errorMap: () => ({ message: 'Оберіть коректний слот компонента' }),
  }),
  currentSlots: buildSlotsSchema.default({}),
  onlyCompatible: z.boolean().default(false),
  search: z.string().trim().max(120).optional(),
});

export const autoBuildBodySchema = z.object({
  budget: z
    .number({ required_error: 'Вкажіть бюджет у гривнях' })
    .int('Бюджет має бути цілим числом')
    .min(5000, 'Мінімальний бюджет для розрахунку — 5 000 ₴')
    .max(500000, 'Максимальний бюджет — 500 000 ₴'),
  purpose: z.enum(AUTO_BUILD_PURPOSES, {
    errorMap: () => ({ message: 'Оберіть сценарій використання (GAMING, WORKSTATION або OFFICE)' }),
  }),
  platform: z.enum(PLATFORM_PREFERENCES).default('ANY'),
});

export const createSavedBuildBodySchema = z.object({
  name: z
    .string({ required_error: 'Вкажіть назву збірки' })
    .trim()
    .min(2, 'Назва збірки має містити щонайменше 2 символи')
    .max(120, 'Назва збірки занадто довга'),
  purpose: z.enum(BUILD_PURPOSES).default('CUSTOM'),
  slots: buildSlotsSchema.refine(
    (slots) => Object.values(slots).some((id) => typeof id === 'string' && id.length > 0),
    { message: 'Додайте щонайменше один компонент перед збереженням збірки' },
  ),
});

export const buildIdParamSchema = z.object({
  id: z.string().min(1, 'Некоректний ідентифікатор збірки'),
});

export type ValidateBuildBody = z.infer<typeof validateBuildBodySchema>;
export type CompatibleProductsBody = z.infer<typeof compatibleProductsBodySchema>;
export type AutoBuildBody = z.infer<typeof autoBuildBodySchema>;
export type CreateSavedBuildBody = z.infer<typeof createSavedBuildBodySchema>;
