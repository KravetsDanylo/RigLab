import { Router } from 'express';
import * as configuratorController from '../controllers/configuratorController.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  autoBuildBodySchema,
  buildIdParamSchema,
  compatibleProductsBodySchema,
  createSavedBuildBodySchema,
  validateBuildBodySchema,
} from '../validators/configuratorValidators.js';

export const configuratorRouter = Router();

configuratorRouter.post(
  '/validate',
  validate({ body: validateBuildBodySchema }),
  asyncHandler(configuratorController.validateBuildHandler),
);
configuratorRouter.post(
  '/compatible',
  validate({ body: compatibleProductsBodySchema }),
  asyncHandler(configuratorController.compatibleHandler),
);
configuratorRouter.post(
  '/auto-build',
  validate({ body: autoBuildBodySchema }),
  asyncHandler(configuratorController.autoBuildHandler),
);

export const buildsRouter = Router();

buildsRouter.get('/', requireAuth, asyncHandler(configuratorController.listMyBuilds));
buildsRouter.get(
  '/:id',
  requireAuth,
  validate({ params: buildIdParamSchema }),
  asyncHandler(configuratorController.getBuildById),
);
buildsRouter.post(
  '/',
  requireAuth,
  validate({ body: createSavedBuildBodySchema }),
  asyncHandler(configuratorController.createBuild),
);
buildsRouter.delete(
  '/:id',
  requireAuth,
  validate({ params: buildIdParamSchema }),
  asyncHandler(configuratorController.deleteBuild),
);
