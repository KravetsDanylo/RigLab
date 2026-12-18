import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ASSEMBLY_FEE_UAH } from '@riglab/shared';
import { app } from '../app.js';
import { prisma } from '../lib/prisma.js';

describe('RigLab REST API Integration Suite', () => {
  let clientToken = '';
  let adminToken = '';
  let testUserToken = '';
  let testUserId = '';
  let testUserEmail = '';
  let createdOrderId = '';
  let createdOrderProductId = '';
  let initialStockBeforeOrder = 0;
  let createdAdminProductId = '';

  beforeAll(async () => {
    const clientLogin = await request(app).post('/api/auth/login').send({
      email: 'client@riglab.ua',
      password: 'Client123!',
    });
    expect(clientLogin.status).toBe(200);
    clientToken = clientLogin.body.data.token as string;

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@riglab.ua',
      password: 'Admin123!',
    });
    expect(adminLogin.status).toBe(200);
    adminToken = adminLogin.body.data.token as string;
  });

  afterAll(async () => {
    // Clean up records created exclusively during this test run
    if (createdOrderId) {
      await prisma.order.deleteMany({ where: { id: createdOrderId } });
    }
    if (createdAdminProductId) {
      await prisma.product.deleteMany({ where: { id: createdAdminProductId } });
    }
    if (testUserId) {
      await prisma.user.deleteMany({ where: { id: testUserId } });
    }
    await prisma.$disconnect();
  });

  // ==================== 1. Auth & RBAC ====================

  describe('Auth API (/api/auth)', () => {
    it('registers a new USER, returns JWT without passwordHash, and rejects duplicate email', async () => {
      testUserEmail = `test.user.${Date.now()}@riglab.ua`;
      const regRes = await request(app).post('/api/auth/register').send({
        name: 'Тестовий Покупець',
        email: testUserEmail,
        password: 'TestPassword123!',
        phone: '+380671112233',
      });

      expect(regRes.status).toBe(201);
      expect(regRes.body.data.token).toBeTruthy();
      expect(regRes.body.data.user.email).toBe(testUserEmail);
      expect(regRes.body.data.user.role).toBe('USER');
      expect(regRes.body.data.user.passwordHash).toBeUndefined();

      testUserToken = regRes.body.data.token as string;
      testUserId = regRes.body.data.user.id as string;

      const dupRes = await request(app).post('/api/auth/register').send({
        name: 'Дублікат',
        email: testUserEmail,
        password: 'TestPassword123!',
      });
      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('rejects invalid login credentials (401) and invalid Zod payloads (400)', async () => {
      const badPass = await request(app).post('/api/auth/login').send({
        email: 'client@riglab.ua',
        password: 'WrongPassword!',
      });
      expect(badPass.status).toBe(401);

      const badBody = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: '123',
      });
      expect(badBody.status).toBe(400);
      expect(badBody.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('protects /api/auth/me with requireAuth and returns current user profile', async () => {
      const unauth = await request(app).get('/api/auth/me');
      expect(unauth.status).toBe(401);

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${clientToken}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.data.email).toBe('client@riglab.ua');
      expect(meRes.body.data.passwordHash).toBeUndefined();
    });
  });

  // ==================== 2. Catalog, Filters & Reviews ====================

  describe('Catalog & Reviews API (/api/categories, /api/products)', () => {
    it('lists all 8 categories with active product counts', async () => {
      const res = await request(app).get('/api/categories');
      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(8);
      for (const cat of res.body.data) {
        expect(cat.productCount).toBeGreaterThanOrEqual(9);
      }
    });

    it('supports category, dynamic spec.*, sorting, and pagination on GET /api/products', async () => {
      const res = await request(app).get(
        '/api/products?category=cpu&spec.socket=AM5&sort=price_asc&page=1&limit=10',
      );
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(3);
      expect(res.body.meta.total).toBe(res.body.data.length);

      const prices = (res.body.data as { price: number; specs: { socket: string } }[]).map((p) => {
        expect(p.specs.socket).toBe('AM5');
        return p.price;
      });
      expect(prices).toEqual([...prices].sort((a, b) => a - b));
    });

    it('returns dynamic filter facets for a category', async () => {
      const res = await request(app).get('/api/products/filters/motherboard');
      expect(res.status).toBe(200);
      expect(res.body.data.brands.length).toBeGreaterThan(0);
      expect(res.body.data.priceRange.max).toBeGreaterThan(res.body.data.priceRange.min);
      expect(res.body.data.specOptions.socket).toContain('AM5');
      expect(res.body.data.specOptions.memoryType).toEqual(['DDR4', 'DDR5']);
    });

    it('returns full product details with compatible products and allows authenticated review creation', async () => {
      const listRes = await request(app).get('/api/products?category=cpu&limit=1');
      const cpuId = listRes.body.data[0].id as string;

      const detailRes = await request(app).get(`/api/products/${cpuId}`);
      expect(detailRes.status).toBe(200);
      expect(detailRes.body.data.id).toBe(cpuId);
      expect(detailRes.body.data.compatibleProducts.length).toBeGreaterThan(0);

      const unauthReview = await request(app).post(`/api/products/${cpuId}/reviews`).send({
        rating: 5,
        comment: 'Чудовий процесор!',
      });
      expect(unauthReview.status).toBe(401);

      const reviewRes = await request(app)
        .post(`/api/products/${cpuId}/reviews`)
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({
          rating: 5,
          comment: 'Працює швидко та стабільно, рекомендую!',
        });
      expect(reviewRes.status).toBe(201);
      expect(reviewRes.body.data.rating).toBe(5);
      expect(reviewRes.body.data.userName).toBe('Тестовий Покупець');
    });
  });

  // ==================== 3. Configurator & Saved Builds ====================

  describe('Configurator & Saved Builds API (/api/configurator, /api/builds)', () => {
    it('validates incompatible and compatible builds via POST /api/configurator/validate', async () => {
      const [am5Cpu, lgaMb, am5Mb] = await Promise.all([
        prisma.product.findUniqueOrThrow({ where: { sku: 'RL-CPU-005' } }),
        prisma.product.findUniqueOrThrow({ where: { sku: 'RL-MB-007' } }),
        prisma.product.findUniqueOrThrow({ where: { sku: 'RL-MB-005' } }),
      ]);

      const badRes = await request(app).post('/api/configurator/validate').send({
        slots: { cpu: am5Cpu.id, motherboard: lgaMb.id },
      });
      expect(badRes.status).toBe(200);
      expect(badRes.body.data.isCompatible).toBe(false);
      expect(badRes.body.data.status).toBe('INCOMPATIBLE');
      expect(badRes.body.data.issues.some((i: { ruleCode: string }) => i.ruleCode === 'R1')).toBe(
        true,
      );

      const okRes = await request(app).post('/api/configurator/validate').send({
        slots: { cpu: am5Cpu.id, motherboard: am5Mb.id },
      });
      expect(okRes.status).toBe(200);
      expect(okRes.body.data.isCompatible).toBe(true);
    });

    it('filters compatible candidates for a target slot via POST /api/configurator/compatible', async () => {
      const am5Cpu = await prisma.product.findUniqueOrThrow({ where: { sku: 'RL-CPU-004' } });

      const res = await request(app).post('/api/configurator/compatible').send({
        targetSlot: 'motherboard',
        currentSlots: { cpu: am5Cpu.id },
        onlyCompatible: true,
      });

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(3);
      for (const entry of res.body.data as {
        isCompatible: boolean;
        product: { specs: { socket: string } };
      }[]) {
        expect(entry.isCompatible).toBe(true);
        expect(entry.product.specs.socket).toBe('AM5');
      }
    });

    it('generates optimal builds via POST /api/configurator/auto-build and handles low budget', async () => {
      const okRes = await request(app).post('/api/configurator/auto-build').send({
        budget: 55000,
        purpose: 'GAMING',
        platform: 'ANY',
      });
      expect(okRes.status).toBe(200);
      expect(okRes.body.data.validation.isCompatible).toBe(true);
      expect(okRes.body.data.totalPrice).toBeLessThanOrEqual(55000);
      expect(okRes.body.data.slots.gpu).toBeDefined();

      const lowRes = await request(app).post('/api/configurator/auto-build').send({
        budget: 5000,
        purpose: 'GAMING',
        platform: 'ANY',
      });
      expect(lowRes.status).toBe(400);
      expect(lowRes.body.error.code).toBe('INSUFFICIENT_BUDGET');
      expect(lowRes.body.error.details.minimumBudget).toBeGreaterThan(5000);
    });

    it('creates, reads, enforces ownership, and deletes saved builds (/api/builds)', async () => {
      const [cpu, mb] = await Promise.all([
        prisma.product.findUniqueOrThrow({ where: { sku: 'RL-CPU-004' } }),
        prisma.product.findUniqueOrThrow({ where: { sku: 'RL-MB-004' } }),
      ]);

      const unauth = await request(app).get('/api/builds');
      expect(unauth.status).toBe(401);

      const createRes = await request(app)
        .post('/api/builds')
        .set('Authorization', `Bearer ${testUserToken}`)
        .send({
          name: 'Тестова збірка AM5',
          purpose: 'GAMING',
          slots: { cpu: cpu.id, motherboard: mb.id },
        });
      expect(createRes.status).toBe(201);
      const buildId = createRes.body.data.id as string;
      expect(createRes.body.data.items).toHaveLength(2);

      // Another regular USER cannot delete someone else's build (403)
      const forbiddenDel = await request(app)
        .delete(`/api/builds/${buildId}`)
        .set('Authorization', `Bearer ${clientToken}`);
      expect(forbiddenDel.status).toBe(403);

      const getRes = await request(app)
        .get(`/api/builds/${buildId}`)
        .set('Authorization', `Bearer ${testUserToken}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.data.name).toBe('Тестова збірка AM5');

      const delRes = await request(app)
        .delete(`/api/builds/${buildId}`)
        .set('Authorization', `Bearer ${testUserToken}`);
      expect(delRes.status).toBe(200);
      expect(delRes.body.data.deleted).toBe(true);
    });
  });

  // ==================== 4. Transactional Orders & Guest Checkout ====================

  describe('Transactional Orders API (/api/orders)', () => {
    it('creates a guest order with assembly fee, decrements stock, and secures receipt access', async () => {
      const product = await prisma.product.findUniqueOrThrow({ where: { sku: 'RL-SSD-001' } });
      createdOrderProductId = product.id;
      initialStockBeforeOrder = product.stock;

      const createRes = await request(app)
        .post('/api/orders')
        .send({
          customerName: 'Гість Тестовий',
          customerEmail: 'guest.test@riglab.ua',
          customerPhone: '+380679998877',
          deliveryMethod: 'NOVA_POSHTA',
          deliveryAddress: 'м. Львів, Відділення №15',
          paymentMethod: 'CARD_DEMO',
          includeAssembly: true,
          notes: 'Тестове замовлення',
          items: [{ productId: product.id, quantity: 2 }],
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.data.orderNumber).toMatch(/^RL-\d{4}-\d{4}$/);
      expect(createRes.body.data.assemblyFee).toBe(ASSEMBLY_FEE_UAH);
      expect(createRes.body.data.totalAmount).toBe(product.price * 2 + ASSEMBLY_FEE_UAH);
      expect(createRes.body.data.guestAccessToken).toBeTruthy();

      createdOrderId = createRes.body.data.id as string;
      const guestToken = createRes.body.data.guestAccessToken as string;

      // Verify stock decremented transactionally in DB
      const afterOrder = await prisma.product.findUniqueOrThrow({ where: { id: product.id } });
      expect(afterOrder.stock).toBe(initialStockBeforeOrder - 2);

      // Unauthenticated request without guest token must be rejected (401)
      const noTokenRes = await request(app).get(`/api/orders/${createdOrderId}`);
      expect(noTokenRes.status).toBe(401);

      // Guest token allows reading the receipt (200)
      const withTokenRes = await request(app).get(
        `/api/orders/${createdOrderId}?token=${encodeURIComponent(guestToken)}`,
      );
      expect(withTokenRes.status).toBe(200);
      expect(withTokenRes.body.data.id).toBe(createdOrderId);
    });

    it('rejects order with 409 INSUFFICIENT_STOCK when requested quantity exceeds stock', async () => {
      const rareGpu = await prisma.product.findUniqueOrThrow({ where: { sku: 'RL-GPU-009' } });
      const res = await request(app)
        .post('/api/orders')
        .send({
          customerName: 'Тест Залишку',
          customerEmail: 'stock@riglab.ua',
          customerPhone: '+380671230000',
          deliveryMethod: 'PICKUP',
          deliveryAddress: 'Шоурум Львів',
          paymentMethod: 'COD',
          includeAssembly: false,
          items: [{ productId: rareGpu.id, quantity: rareGpu.stock + 5 }],
        });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INSUFFICIENT_STOCK');
    });

    it('lists authenticated client orders via GET /api/orders/my', async () => {
      const res = await request(app)
        .get('/api/orders/my')
        .set('Authorization', `Bearer ${clientToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThanOrEqual(2);
    });
  });

  // ==================== 5. Admin RBAC, CRUD, Stock Restoration & Analytics ====================

  describe('Admin API & RBAC (/api/admin)', () => {
    it('enforces 401 for unauthenticated and 403 for USER on /api/admin/* endpoints', async () => {
      const unauth = await request(app).get('/api/admin/analytics');
      expect(unauth.status).toBe(401);

      const userForbidden = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${clientToken}`);
      expect(userForbidden.status).toBe(403);
    });

    it('returns analytics KPIs, charts, low stock alerts, and UTF-8 BOM CSV export for ADMIN', async () => {
      const analyticsRes = await request(app)
        .get('/api/admin/analytics')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(analyticsRes.status).toBe(200);
      expect(analyticsRes.body.data.kpi.ordersCount).toBeGreaterThanOrEqual(5);
      expect(analyticsRes.body.data.kpi.totalRevenue).toBeGreaterThan(0);
      expect(analyticsRes.body.data.kpi.lowStockCount).toBeGreaterThan(0);
      expect(analyticsRes.body.data.salesByDate.length).toBeGreaterThan(0);
      expect(analyticsRes.body.data.revenueByCategory.length).toBeGreaterThan(0);
      expect(analyticsRes.body.data.topProducts.length).toBeGreaterThan(0);

      const csvRes = await request(app)
        .get('/api/admin/reports/sales.csv')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(csvRes.status).toBe(200);
      expect(csvRes.headers['content-type']).toContain('text/csv');
      expect(csvRes.text.startsWith('\uFEFF')).toBe(true);
      expect(csvRes.text).toContain('Номер замовлення');
      expect(csvRes.text).toContain('RL-2026-0001');

      // Invalid calendar date must return 400 (never 500)
      const invalidDateRes = await request(app)
        .get('/api/admin/analytics?from=2026-99-99')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(invalidDateRes.status).toBe(400);
      expect(invalidDateRes.body.error.code).toBe('VALIDATION_ERROR');

      const nonexistentFebRes = await request(app)
        .get('/api/admin/analytics?from=2026-02-30')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(nonexistentFebRes.status).toBe(400);
      expect(nonexistentFebRes.body.error.code).toBe('VALIDATION_ERROR');

      const reversedCsvRes = await request(app)
        .get('/api/admin/reports/sales.csv?from=2026-12-31&to=2026-01-01')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(reversedCsvRes.status).toBe(400);
      expect(reversedCsvRes.body.error.code).toBe('BAD_REQUEST');
    });

    it('supports full Admin product CRUD with Zod specs validation', async () => {
      // Invalid specs for PSU -> 400
      const invalidSpecsRes = await request(app)
        .post('/api/admin/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          sku: `RL-TEST-BAD-${Date.now()}`,
          name: 'Invalid PSU Test',
          brand: 'TestBrand',
          categorySlug: 'psu',
          price: 3000,
          stock: 5,
          tdpWatts: 0,
          performanceScore: 70,
          imageUrl: '/images/psu-modular.jpg',
          description: 'Тестовий невалідний товар для перевірки Zod',
          specs: { wattage: 100 }, // below min 300W and missing required fields
        });
      expect(invalidSpecsRes.status).toBe(400);

      // Unsafe imageUrl (XSS protocol / path traversal) -> 400
      const unsafeImageRes = await request(app)
        .post('/api/admin/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          sku: `RL-TEST-XSS-${Date.now()}`,
          name: 'Unsafe Image Product',
          brand: 'TestBrand',
          categorySlug: 'psu',
          price: 4500,
          stock: 5,
          tdpWatts: 0,
          performanceScore: 70,
          imageUrl: 'javascript:alert(1)',
          description: 'Перевірка захисту imageUrl від XSS та зовнішніх посилань',
          specs: {
            wattage: 750,
            efficiency: '80+ Gold',
            modular: 'Full',
            formFactor: 'ATX',
          },
        });
      expect(unsafeImageRes.status).toBe(400);
      expect(unsafeImageRes.body.error.code).toBe('VALIDATION_ERROR');

      // Valid product creation -> 201
      const uniqueSku = `RL-TEST-PSU-${Date.now()}`;
      const createRes = await request(app)
        .post('/api/admin/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          sku: uniqueSku,
          name: 'Test Modular PSU 750W',
          brand: 'Seasonic',
          categorySlug: 'psu',
          price: 4500,
          stock: 8,
          tdpWatts: 0,
          performanceScore: 80,
          imageUrl: '/images/psu-modular.jpg',
          description: 'Тестовий модульний блок живлення для інтеграційного тесту',
          specs: {
            wattage: 750,
            efficiency: '80+ Gold',
            modular: 'Full',
            formFactor: 'ATX',
          },
        });
      expect(createRes.status).toBe(201);
      createdAdminProductId = createRes.body.data.id as string;

      // Update price & stock -> 200
      const patchRes = await request(app)
        .patch(`/api/admin/products/${createdAdminProductId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ price: 4299, stock: 12 });
      expect(patchRes.status).toBe(200);
      expect(patchRes.body.data.price).toBe(4299);
      expect(patchRes.body.data.stock).toBe(12);

      // Delete unreferenced product -> hard delete
      const delRes = await request(app)
        .delete(`/api/admin/products/${createdAdminProductId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);
      expect(delRes.body.data.deleted).toBe(true);
      expect(delRes.body.data.softDeleted).toBe(false);
      createdAdminProductId = '';
    });

    it('restores stock transactionally when ADMIN cancels an order and blocks reopening', async () => {
      expect(createdOrderId).toBeTruthy();

      const cancelRes = await request(app)
        .patch(`/api/admin/orders/${createdOrderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'CANCELLED' });

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.status).toBe('CANCELLED');

      // Stock MUST be restored to exact initial value before guest order!
      const restoredProduct = await prisma.product.findUniqueOrThrow({
        where: { id: createdOrderProductId },
      });
      expect(restoredProduct.stock).toBe(initialStockBeforeOrder);

      // Reopening a cancelled order must fail with 400
      const reopenRes = await request(app)
        .patch(`/api/admin/orders/${createdOrderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'CONFIRMED' });
      expect(reopenRes.status).toBe(400);
      expect(reopenRes.body.error.code).toBe('ORDER_ALREADY_CANCELLED');
    });
  });
});
