import type { ApiErrorResponse, ApiMeta, ApiSuccessResponse } from '@riglab/shared';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  token?: string | null;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<{ data: T; meta?: ApiMeta }> {
  const { body, token, headers, ...rest } = options;

  const requestHeaders = new Headers(headers);
  if (body !== undefined && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json');
  }
  if (token) {
    requestHeaders.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`/api${endpoint}`, {
    ...rest,
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const payload = (await response.json().catch(() => null)) as
    | ApiSuccessResponse<T>
    | ApiErrorResponse
    | null;

  if (!response.ok) {
    const errorBody = payload && 'error' in payload ? payload.error : null;
    throw new ApiClientError(
      response.status,
      errorBody?.code ?? 'HTTP_ERROR',
      errorBody?.message ?? 'Не вдалося виконати запит до сервера',
      errorBody?.details,
    );
  }

  if (!payload || !('data' in payload)) {
    throw new ApiClientError(500, 'INVALID_RESPONSE', 'Некоректна відповідь сервера');
  }

  return {
    data: payload.data,
    meta: payload.meta,
  };
}
