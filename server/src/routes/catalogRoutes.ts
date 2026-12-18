import { Router } from 'express';
import * as catalogController from '../controllers/catalogController.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  categorySlugParamSchema,
  createReviewBodySchema,
  productIdParamSchema,
  productsQuerySchema,
} from '../validators/catalogValidators.js';

export const categoriesRouter = Router();
categoriesRouter.get('/', asyncHandler(catalogController.getCategories));

export const productsRouter = Router();
productsRouter.get('/', validate({ query: productsQuerySchema }), asyncHandler(catalogController.getProducts));
productsRouter.get(
  '/filters/:categorySlug',
  validate({ params: categorySlugParamSchema }),
  asyncHandler(catalogController.getCategoryFilters),
);
productsRouter.get(
  '/:id',
  validate({ params: productIdParamSchema }),
  asyncHandler(catalogController.getProductById),
);
productsRouter.post(
  '/:id/reviews',
  requireAuth,
  validate({ params: productIdParamSchema, body: createReviewBodySchema }),
  asyncHandler(catalogController.createReview),
);
