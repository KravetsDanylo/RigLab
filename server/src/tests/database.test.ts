import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { CATEGORY_SLUGS, type CategorySlug, type ProductDto, type ProductSpecs } from '@riglab/shared';
import { generateAutoBuild } from '../engines/index.js';
import { prisma } from '../lib/prisma.js';
import { parseProductSpecs } from '../validators/specs.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const clientPublicDir = path.resolve(currentDir, '../../../client/public');

describe('Database Seed & Local Assets Integrity', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('contains all 8 expected hardware categories', async () => {
    const categories = await prisma.category.findMany({ orderBy: { sortOrder: 'asc' } });
    expect(categories).toHaveLength(8);
    expect(categories.map((c) => c.slug)).toEqual([...CATEGORY_SLUGS]);
  });

  it('contains 72 products with valid Zod specs and existing local image files', async () => {
    const products = await prisma.product.findMany({
      include: { category: true },
    });

    expect(products.length).toBeGreaterThanOrEqual(72);

    for (const product of products) {
      const slug = product.category.slug as CategorySlug;
      expect(() => parseProductSpecs(slug, product.specs)).not.toThrow();
      expect(product.imageUrl.startsWith('/images/')).toBe(true);

      const imageDiskPath = path.join(clientPublicDir, product.imageUrl.replace(/^\//, ''));
      expect(fs.existsSync(imageDiskPath), `Missing image asset: ${product.imageUrl}`).toBe(true);
    }
  });

  it('contains demo USER and ADMIN accounts, saved builds, and demo orders', async () => {
    const [client, admin, buildsCount, ordersCount] = await Promise.all([
      prisma.user.findUnique({ where: { email: 'client@riglab.ua' } }),
      prisma.user.findUnique({ where: { email: 'admin@riglab.ua' } }),
      prisma.savedBuild.count(),
      prisma.order.count(),
    ]);

    expect(client?.role).toBe('USER');
    expect(admin?.role).toBe('ADMIN');
    expect(buildsCount).toBeGreaterThanOrEqual(2);
    expect(ordersCount).toBeGreaterThanOrEqual(5);
  });

  it('produces valid 0-error AutoBuild configurations from the 72 seeded catalog products across all 3 scenarios', async () => {
    const records = await prisma.product.findMany({ include: { category: true } });
    const catalog: ProductDto[] = records.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      brand: p.brand,
      categoryId: p.categoryId,
      categorySlug: p.category.slug as CategorySlug,
      categoryNameUk: p.category.nameUk,
      price: p.price,
      stock: p.stock,
      tdpWatts: p.tdpWatts,
      performanceScore: p.performanceScore,
      rating: p.rating,
      reviewsCount: p.reviewsCount,
      imageUrl: p.imageUrl,
      description: p.description,
      specs: p.specs as unknown as ProductSpecs,
      isActive: p.isActive,
      createdAt: p.createdAt.toISOString(),
    }));

    const office = generateAutoBuild(catalog, { budget: 22000, purpose: 'OFFICE', platform: 'ANY' });
    expect(office.validation.isCompatible).toBe(true);
    expect(office.totalPrice).toBeLessThanOrEqual(22000);
    expect(office.slots.gpu).toBeUndefined();
    expect((office.slots.cpu?.specs as { hasIntegratedGpu?: boolean })?.hasIntegratedGpu).toBe(true);
    expect(office.validation.issues.some((i) => i.ruleCode === 'R8_IGPU')).toBe(false);

    const officeIntel = generateAutoBuild(catalog, {
      budget: 25000,
      purpose: 'OFFICE',
      platform: 'INTEL',
    });
    expect(officeIntel.validation.isCompatible).toBe(true);
    expect(officeIntel.slots.gpu).toBeUndefined();
    expect(
      (officeIntel.slots.cpu?.specs as { hasIntegratedGpu?: boolean })?.hasIntegratedGpu,
    ).toBe(true);
    expect(officeIntel.validation.issues.some((i) => i.ruleCode === 'R8_IGPU')).toBe(false);

    const gamingMid = generateAutoBuild(catalog, { budget: 45000, purpose: 'GAMING', platform: 'AMD' });
    expect(gamingMid.validation.isCompatible).toBe(true);
    expect(gamingMid.totalPrice).toBeLessThanOrEqual(45000);
    expect(gamingMid.slots.gpu).toBeDefined();

    const gamingHigh = generateAutoBuild(catalog, { budget: 110000, purpose: 'GAMING', platform: 'ANY' });
    expect(gamingHigh.validation.isCompatible).toBe(true);
    expect(gamingHigh.totalPrice).toBeLessThanOrEqual(110000);
    expect(gamingHigh.overallScore).toBeGreaterThanOrEqual(gamingMid.overallScore);

    const workstation = generateAutoBuild(catalog, {
      budget: 85000,
      purpose: 'WORKSTATION',
      platform: 'INTEL',
    });
    expect(workstation.validation.isCompatible).toBe(true);
    expect(workstation.totalPrice).toBeLessThanOrEqual(85000);
    expect(workstation.slots.cpu?.brand).toBe('Intel');
  });
});
