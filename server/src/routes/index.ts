import { Router } from 'express';
import { adminRouter } from './adminRoutes.js';
import { authRouter } from './authRoutes.js';
import { categoriesRouter, productsRouter } from './catalogRoutes.js';
import { buildsRouter, configuratorRouter } from './configuratorRoutes.js';
import { healthRouter } from './healthRoutes.js';
import { ordersRouter } from './orderRoutes.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/categories', categoriesRouter);
apiRouter.use('/products', productsRouter);
apiRouter.use('/configurator', configuratorRouter);
apiRouter.use('/builds', buildsRouter);
apiRouter.use('/orders', ordersRouter);
apiRouter.use('/admin', adminRouter);
