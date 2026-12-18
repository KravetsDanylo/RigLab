import type { Request, Response } from 'express';
import type { ApiSuccessResponse, AuthResponseDto, UserDto } from '@riglab/shared';
import * as authService from '../services/authService.js';
import { AppError } from '../utils/appError.js';
import type { LoginBody, RegisterBody } from '../validators/authValidators.js';

export async function register(req: Request, res: Response): Promise<void> {
  const result = await authService.registerUser(req.body as RegisterBody);
  const response: ApiSuccessResponse<AuthResponseDto> = { data: result };
  res.status(201).json(response);
}

export async function login(req: Request, res: Response): Promise<void> {
  const result = await authService.loginUser(req.body as LoginBody);
  const response: ApiSuccessResponse<AuthResponseDto> = { data: result };
  res.status(200).json(response);
}

export async function me(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw AppError.unauthorized();
  }
  const user = await authService.getCurrentUser(req.user.id);
  const response: ApiSuccessResponse<UserDto> = { data: user };
  res.status(200).json(response);
}
