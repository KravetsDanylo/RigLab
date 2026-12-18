import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { requireAdmin, requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  adminCreateProductBodySchema,
  adminEntityIdParamSchema,
  adminOrdersQuerySchema,
  adminProductsQuerySchema,
  adminUpdateOrderStatusBodySchema,
  adminUpdateProductBodySchema,
  analyticsQuerySchema,
} from '../validators/adminValidators.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireAdmin);

adminRouter.get(
  '/analytics',
  validate({ query: analyticsQuerySchema }),
  asyncHandler(adminController.getAnalytics),
);
adminRouter.get(
  '/reports/sales.csv',
  validate({ query: analyticsQuerySchema }),
  asyncHandler(adminController.exportSalesCsv),
);

adminRouter.get(
  '/products',
  validate({ query: adminProductsQuerySchema }),
  asyncHandler(adminController.listProducts),
);
adminRouter.post(
  '/products',
  validate({ body: adminCreateProductBodySchema }),
  asyncHandler(adminController.createProduct),
);
adminRouter.patch(
  '/products/:id',
  validate({ params: adminEntityIdParamSchema, body: adminUpdateProductBodySchema }),
  asyncHandler(adminController.updateProduct),
);
adminRouter.delete(
  '/products/:id',
  validate({ params: adminEntityIdParamSchema }),
  asyncHandler(adminController.deleteProduct),
);

adminRouter.get(
  '/orders',
  validate({ query: adminOrdersQuerySchema }),
  asyncHandler(adminController.listOrders),
);
adminRouter.patch(
  '/orders/:id/status',
  validate({ params: adminEntityIdParamSchema, body: adminUpdateOrderStatusBodySchema }),
  asyncHandler(adminController.updateOrderStatus),
);
