import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import type { ApiErrorResponse } from '@riglab/shared';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

export function notFoundHandler(req: Request, res: Response): void {
  const payload: ApiErrorResponse = {
    error: {
      code: 'NOT_FOUND',
      message: `Маршрут ${req.method} ${req.originalUrl} не знайдено`,
    },
  };
  res.status(404).json(payload);
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    const payload: ApiErrorResponse = {
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    };
    res.status(err.statusCode).json(payload);
    return;
  }

  if (err instanceof ZodError) {
    const payload: ApiErrorResponse = {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Помилка валідації вхідних даних',
        details: err.flatten(),
      },
    };
    res.status(400).json(payload);
    return;
  }

  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    const payload: ApiErrorResponse = {
      error: {
        code: 'INVALID_JSON',
        message: 'Некоректний формат JSON у тілі запиту',
      },
    };
    res.status(400).json(payload);
    return;
  }

  if (env.NODE_ENV !== 'test') {
    console.error('[RigLab API Error]', err);
  }

  const payload: ApiErrorResponse = {
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Внутрішня помилка сервера. Спробуйте пізніше.',
    },
  };
  res.status(500).json(payload);
}
