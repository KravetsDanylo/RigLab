import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { requireAuth } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { loginBodySchema, registerBodySchema } from '../validators/authValidators.js';

export const authRouter = Router();

authRouter.post('/register', validate({ body: registerBodySchema }), asyncHandler(authController.register));
authRouter.post('/login', validate({ body: loginBodySchema }), asyncHandler(authController.login));
authRouter.get('/me', requireAuth, asyncHandler(authController.me));
