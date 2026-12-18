import type { Request, Response } from 'express';
import type { AdminAnalyticsDto, ApiSuccessResponse, OrderDto, ProductDto } from '@riglab/shared';
import * as adminService from '../services/adminService.js';
import { AppError } from '../utils/appError.js';
import type {
  AdminCreateProductBody,
  AdminOrdersQuery,
  AdminProductsQuery,
  AdminUpdateOrderStatusBody,
  AdminUpdateProductBody,
  AnalyticsQuery,
} from '../validators/adminValidators.js';

export async function getAnalytics(req: Request, res: Response): Promise<void> {
  const analytics = await adminService.getAnalytics(req.query as unknown as AnalyticsQuery);
  const response: ApiSuccessResponse<AdminAnalyticsDto> = { data: analytics };
  res.status(200).json(response);
}

export async function exportSalesCsv(req: Request, res: Response): Promise<void> {
  const csv = await adminService.generateSalesCsv(req.query as unknown as AnalyticsQuery);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="riglab-sales-report.csv"');
  res.status(200).send(csv);
}

export async function listProducts(req: Request, res: Response): Promise<void> {
  const products = await adminService.listAdminProducts(req.query as unknown as AdminProductsQuery);
  const response: ApiSuccessResponse<ProductDto[]> = { data: products };
  res.status(200).json(response);
}

export async function createProduct(req: Request, res: Response): Promise<void> {
  const product = await adminService.createAdminProduct(req.body as AdminCreateProductBody);
  const response: ApiSuccessResponse<ProductDto> = { data: product };
  res.status(201).json(response);
}

export async function updateProduct(req: Request, res: Response): Promise<void> {
  const id = req.params.id;
  if (!id) {
    throw AppError.badRequest('Не вказано ідентифікатор товару');
  }
  const product = await adminService.updateAdminProduct(id, req.body as AdminUpdateProductBody);
  const response: ApiSuccessResponse<ProductDto> = { data: product };
  res.status(200).json(response);
}

export async function deleteProduct(req: Request, res: Response): Promise<void> {
  const id = req.params.id;
  if (!id) {
    throw AppError.badRequest('Не вказано ідентифікатор товару');
  }
  const result = await adminService.deleteAdminProduct(id);
  res.status(200).json({ data: result });
}

export async function listOrders(req: Request, res: Response): Promise<void> {
  const orders = await adminService.listAdminOrders(req.query as unknown as AdminOrdersQuery);
  const response: ApiSuccessResponse<OrderDto[]> = { data: orders };
  res.status(200).json(response);
}

export async function updateOrderStatus(req: Request, res: Response): Promise<void> {
  const id = req.params.id;
  if (!id) {
    throw AppError.badRequest('Не вказано ідентифікатор замовлення');
  }
  const order = await adminService.updateAdminOrderStatus(
    id,
    req.body as AdminUpdateOrderStatusBody,
  );
  const response: ApiSuccessResponse<OrderDto> = { data: order };
  res.status(200).json(response);
}
