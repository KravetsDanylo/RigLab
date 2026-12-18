import type { Request, Response } from 'express';
import type { ApiSuccessResponse, HealthCheckDto } from '@riglab/shared';

export function getHealth(_req: Request, res: Response): void {
  const response: ApiSuccessResponse<HealthCheckDto> = {
    data: {
      status: 'ok',
      service: 'riglab-api',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
    },
  };
  res.status(200).json(response);
}
