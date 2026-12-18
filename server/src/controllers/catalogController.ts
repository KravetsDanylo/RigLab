import type { Request, Response } from 'express';
import type {
  ApiSuccessResponse,
  CategoryDto,
  CategoryFiltersDto,
  CategorySlug,
  ProductDetailDto,
  ProductDto,
  ReviewDto,
} from '@riglab/shared';
import * as catalogService from '../services/catalogService.js';
import { AppError } from '../utils/appError.js';
import type { CreateReviewBody, ProductsQuery } from '../validators/catalogValidators.js';

export async function getCategories(_req: Request, res: Response): Promise<void> {
  const categories = await catalogService.listCategories();
  const response: ApiSuccessResponse<CategoryDto[]> = { data: categories };
  res.status(200).json(response);
}

export async function getProducts(req: Request, res: Response): Promise<void> {
  const result = await catalogService.listProducts(req.query as unknown as ProductsQuery);
  const response: ApiSuccessResponse<ProductDto[]> = {
    data: result.data,
    meta: result.meta,
  };
  res.status(200).json(response);
}

export async function getCategoryFilters(req: Request, res: Response): Promise<void> {
  const categorySlug = req.params.categorySlug as CategorySlug;
  const filters = await catalogService.getCategoryFilters(categorySlug);
  const response: ApiSuccessResponse<CategoryFiltersDto> = { data: filters };
  res.status(200).json(response);
}

export async function getProductById(req: Request, res: Response): Promise<void> {
  const id = req.params.id;
  if (!id) {
    throw AppError.badRequest('Не вказано ідентифікатор товару');
  }
  const product = await catalogService.getProductById(id);
  const response: ApiSuccessResponse<ProductDetailDto> = { data: product };
  res.status(200).json(response);
}

export async function createReview(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw AppError.unauthorized();
  }
  const id = req.params.id;
  if (!id) {
    throw AppError.badRequest('Не вказано ідентифікатор товару');
  }
  const review = await catalogService.upsertProductReview(
    id,
    req.user.id,
    req.body as CreateReviewBody,
  );
  const response: ApiSuccessResponse<ReviewDto> = { data: review };
  res.status(201).json(response);
}
