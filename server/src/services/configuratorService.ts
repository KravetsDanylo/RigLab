import { BuildPurpose } from '@prisma/client';
import {
  CATEGORY_LABELS_UK,
  CATEGORY_SLUGS,
  type AutoBuildResultDto,
  type BuildSlotsInput,
  type BuildValidationResultDto,
  type CategorySlug,
  type CompatibleCandidateDto,
  type SavedBuildDto,
  type UserRole,
} from '@riglab/shared';
import {
  AutoBuildError,
  evaluateSlotCandidates,
  generateAutoBuild,
  validateBuild,
  type EngineBuildSlots,
} from '../engines/index.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../utils/appError.js';
import { toProductDto, toSavedBuildDto } from '../utils/mappers.js';
import type {
  AutoBuildBody,
  CompatibleProductsBody,
  CreateSavedBuildBody,
} from '../validators/configuratorValidators.js';

async function resolveSlotsToProducts(slotsInput: BuildSlotsInput): Promise<EngineBuildSlots> {
  const entries = (Object.entries(slotsInput) as [CategorySlug, string | undefined][]).filter(
    (entry): entry is [CategorySlug, string] =>
      typeof entry[1] === 'string' && entry[1].trim().length > 0,
  );

  if (entries.length === 0) {
    return {};
  }

  const ids = Array.from(new Set(entries.map(([, id]) => id)));
  const rows = await prisma.product.findMany({
    where: { id: { in: ids } },
    include: { category: { select: { id: true, slug: true, nameUk: true } } },
  });

  const byId = new Map(rows.map((row) => [row.id, toProductDto(row)]));
  const resolved: EngineBuildSlots = {};

  for (const [slot, productId] of entries) {
    const product = byId.get(productId);
    const slotLabel = CATEGORY_LABELS_UK[slot];
    if (!product) {
      throw AppError.badRequest(`Компонент для слота «${slotLabel}» не знайдено в каталозі.`);
    }
    if (product.categorySlug !== slot) {
      throw AppError.badRequest(
        `Товар «${product.name}» належить до категорії «${product.categoryNameUk}» і не може бути встановлений у слот «${slotLabel}».`,
      );
    }
    resolved[slot] = product;
  }

  return resolved;
}

export async function validateConfiguration(
  slotsInput: BuildSlotsInput,
): Promise<BuildValidationResultDto> {
  const resolvedSlots = await resolveSlotsToProducts(slotsInput);
  return validateBuild(resolvedSlots);
}

export async function getCompatibleSlotCandidates(
  input: CompatibleProductsBody,
): Promise<CompatibleCandidateDto[]> {
  const sanitizedCurrentSlots: BuildSlotsInput = { ...input.currentSlots };
  delete sanitizedCurrentSlots[input.targetSlot];

  const [currentSlots, targetRows] = await Promise.all([
    resolveSlotsToProducts(sanitizedCurrentSlots),
    prisma.product.findMany({
      where: {
        isActive: true,
        category: { slug: input.targetSlot },
        ...(input.search && input.search.length > 0
          ? {
              OR: [
                { name: { contains: input.search, mode: 'insensitive' } },
                { brand: { contains: input.search, mode: 'insensitive' } },
                { sku: { contains: input.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: { category: { select: { id: true, slug: true, nameUk: true } } },
      orderBy: [{ stock: 'desc' }, { performanceScore: 'desc' }, { price: 'asc' }],
    }),
  ]);

  const candidates = targetRows.map(toProductDto);
  const evaluated = evaluateSlotCandidates(input.targetSlot, candidates, currentSlots);

  const filtered = input.onlyCompatible
    ? evaluated.filter((entry) => entry.isCompatible)
    : evaluated;

  // Compatible items first, then in-stock, then higher performance
  filtered.sort((a, b) => {
    if (a.isCompatible !== b.isCompatible) return a.isCompatible ? -1 : 1;
    const aInStock = a.product.stock > 0 ? 1 : 0;
    const bInStock = b.product.stock > 0 ? 1 : 0;
    if (aInStock !== bInStock) return bInStock - aInStock;
    return b.product.performanceScore - a.product.performanceScore;
  });

  return filtered;
}

export async function runAutoBuild(input: AutoBuildBody): Promise<AutoBuildResultDto> {
  const rows = await prisma.product.findMany({
    where: {
      isActive: true,
      stock: { gt: 0 },
    },
    include: { category: { select: { id: true, slug: true, nameUk: true } } },
  });

  const catalog = rows.map(toProductDto);

  try {
    return generateAutoBuild(catalog, {
      budget: input.budget,
      purpose: input.purpose,
      platform: input.platform,
    });
  } catch (err) {
    if (err instanceof AutoBuildError) {
      throw AppError.badRequest(
        err.message,
        err.minimumBudget !== undefined ? { minimumBudget: err.minimumBudget } : undefined,
        err.code,
      );
    }
    throw err;
  }
}

export async function listUserBuilds(userId: string): Promise<SavedBuildDto[]> {
  const builds = await prisma.savedBuild.findMany({
    where: { userId },
    include: {
      items: {
        include: {
          product: {
            include: { category: { select: { id: true, slug: true, nameUk: true } } },
          },
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  return builds.map(toSavedBuildDto);
}

export async function getSavedBuildById(
  buildId: string,
  requester: { id: string; role: UserRole },
): Promise<SavedBuildDto> {
  const build = await prisma.savedBuild.findUnique({
    where: { id: buildId },
    include: {
      items: {
        include: {
          product: {
            include: { category: { select: { id: true, slug: true, nameUk: true } } },
          },
        },
      },
    },
  });

  if (!build) {
    throw AppError.notFound('Збережену збірку не знайдено.');
  }

  if (build.userId !== requester.id && requester.role !== 'ADMIN') {
    throw AppError.forbidden('Немає доступу до чужої збереженої збірки.');
  }

  return toSavedBuildDto(build);
}

export async function createSavedBuild(
  userId: string,
  input: CreateSavedBuildBody,
): Promise<SavedBuildDto> {
  const resolvedSlots = await resolveSlotsToProducts(input.slots);
  const validation = validateBuild(resolvedSlots);

  const itemsToCreate = CATEGORY_SLUGS.filter((slug) => Boolean(resolvedSlots[slug])).map(
    (slug) => ({
      slot: slug,
      productId: resolvedSlots[slug]!.id,
      quantity: 1,
    }),
  );

  const created = await prisma.savedBuild.create({
    data: {
      userId,
      name: input.name,
      purpose: input.purpose as BuildPurpose,
      totalPrice: validation.totalPrice,
      estimatedWattage: validation.power.totalWatts,
      isCompatible: validation.isCompatible,
      items: {
        create: itemsToCreate,
      },
    },
    include: {
      items: {
        include: {
          product: {
            include: { category: { select: { id: true, slug: true, nameUk: true } } },
          },
        },
      },
    },
  });

  return toSavedBuildDto(created);
}

export async function deleteSavedBuild(
  buildId: string,
  requester: { id: string; role: UserRole },
): Promise<{ id: string; deleted: boolean }> {
  const existing = await prisma.savedBuild.findUnique({
    where: { id: buildId },
    select: { id: true, userId: true },
  });

  if (!existing) {
    throw AppError.notFound('Збережену збірку не знайдено.');
  }

  if (existing.userId !== requester.id && requester.role !== 'ADMIN') {
    throw AppError.forbidden('Ви не можете видалити чужу збірку.');
  }

  await prisma.savedBuild.delete({ where: { id: buildId } });
  return { id: buildId, deleted: true };
}
