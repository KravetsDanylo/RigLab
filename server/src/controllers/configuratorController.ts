import type { Request, Response } from 'express';
import type {
  ApiSuccessResponse,
  AutoBuildResultDto,
  BuildValidationResultDto,
  CompatibleCandidateDto,
  SavedBuildDto,
} from '@riglab/shared';
import * as configuratorService from '../services/configuratorService.js';
import { AppError } from '../utils/appError.js';
import type {
  AutoBuildBody,
  CompatibleProductsBody,
  CreateSavedBuildBody,
  ValidateBuildBody,
} from '../validators/configuratorValidators.js';

export async function validateBuildHandler(req: Request, res: Response): Promise<void> {
  const { slots } = req.body as ValidateBuildBody;
  const result = await configuratorService.validateConfiguration(slots);
  const response: ApiSuccessResponse<BuildValidationResultDto> = { data: result };
  res.status(200).json(response);
}

export async function compatibleHandler(req: Request, res: Response): Promise<void> {
  const result = await configuratorService.getCompatibleSlotCandidates(
    req.body as CompatibleProductsBody,
  );
  const response: ApiSuccessResponse<CompatibleCandidateDto[]> = { data: result };
  res.status(200).json(response);
}

export async function autoBuildHandler(req: Request, res: Response): Promise<void> {
  const result = await configuratorService.runAutoBuild(req.body as AutoBuildBody);
  const response: ApiSuccessResponse<AutoBuildResultDto> = { data: result };
  res.status(200).json(response);
}

export async function listMyBuilds(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw AppError.unauthorized();
  }
  const builds = await configuratorService.listUserBuilds(req.user.id);
  const response: ApiSuccessResponse<SavedBuildDto[]> = { data: builds };
  res.status(200).json(response);
}

export async function getBuildById(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw AppError.unauthorized();
  }
  const id = req.params.id;
  if (!id) {
    throw AppError.badRequest('Не вказано ідентифікатор збірки');
  }
  const build = await configuratorService.getSavedBuildById(id, req.user);
  const response: ApiSuccessResponse<SavedBuildDto> = { data: build };
  res.status(200).json(response);
}

export async function createBuild(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw AppError.unauthorized();
  }
  const build = await configuratorService.createSavedBuild(
    req.user.id,
    req.body as CreateSavedBuildBody,
  );
  const response: ApiSuccessResponse<SavedBuildDto> = { data: build };
  res.status(201).json(response);
}

export async function deleteBuild(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    throw AppError.unauthorized();
  }
  const id = req.params.id;
  if (!id) {
    throw AppError.badRequest('Не вказано ідентифікатор збірки');
  }
  const result = await configuratorService.deleteSavedBuild(id, req.user);
  res.status(200).json({ data: result });
}
