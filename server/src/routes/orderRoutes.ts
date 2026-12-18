import { Router } from 'express';
import * as orderController from '../controllers/orderController.js';
import { optionalAuth, requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createOrderBodySchema,
  orderIdParamSchema,
  orderQuerySchema,
} from '../validators/orderValidators.js';

export const ordersRouter = Router();

ordersRouter.post(
  '/',
  optionalAuth,
  validate({ body: createOrderBodySchema }),
  asyncHandler(orderController.createOrder),
);
ordersRouter.get('/my', requireAuth, asyncHandler(orderController.getMyOrders));
ordersRouter.get(
  '/:id',
  optionalAuth,
  validate({ params: orderIdParamSchema, query: orderQuerySchema }),
  asyncHandler(orderController.getOrderById),
);
