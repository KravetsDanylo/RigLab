import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { CATEGORY_SLUGS, type CategorySlug } from '@riglab/shared';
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
});
