import type { Request, Response } from 'express';
import type { ApiSuccessResponse, OrderDto } from '@riglab/shared';
import * as orderService from '../services/orderService.js';
import { AppError } from '../utils/appError.js';
import type { CreateOrderBody } from '../validators/orderValidators.js';

export async function createOrder(req: Request, res: Response): Promise<void> {
  const order = await orderService.createOrder(req.body as CreateOrderBody, req.user?.id);
  const response: ApiSuccessResponse<OrderDto> = { data: order };
  res.status(201).json(response);
}

export async function getMyOrders(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw AppError.unauthorized();
  }
  const orders = await orderService.listUserOrders(req.user.id);
  const response: ApiSuccessResponse<OrderDto[]> = { data: orders };
  res.status(200).json(response);
}

export async function getOrderById(req: Request, res: Response): Promise<void> {
  const id = req.params.id;
  if (!id) {
    throw AppError.badRequest('Не вказано ідентифікатор замовлення');
  }
  const token = typeof req.query.token === 'string' ? req.query.token : undefined;
  const order = await orderService.getOrderById(id, req.user, token);
  const response: ApiSuccessResponse<OrderDto> = { data: order };
  res.status(200).json(response);
}
