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

export function extractErrorMessage(
  fallbackMessage: string,
  code: string | undefined,
  details: unknown,
): string {
  if (code === 'VALIDATION_ERROR' && details && typeof details === 'object') {
    const record = details as {
      formErrors?: unknown;
      fieldErrors?: Record<string, unknown>;
    };
    const collected: string[] = [];

    if (Array.isArray(record.formErrors)) {
      for (const msg of record.formErrors) {
        if (typeof msg === 'string' && msg.trim().length > 0) {
          collected.push(msg.trim());
        }
      }
    }

    if (record.fieldErrors && typeof record.fieldErrors === 'object') {
      for (const fieldMessages of Object.values(record.fieldErrors)) {
        if (Array.isArray(fieldMessages)) {
          for (const msg of fieldMessages) {
            if (typeof msg === 'string' && msg.trim().length > 0) {
              collected.push(msg.trim());
            }
          }
        }
      }
    }

    const unique = Array.from(new Set(collected));
    if (unique.length > 0) {
      return unique.slice(0, 3).join('. ');
    }
  }

  return fallbackMessage;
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
    const code = errorBody?.code ?? 'HTTP_ERROR';
    const message = extractErrorMessage(
      errorBody?.message ?? 'Не вдалося виконати запит до сервера',
      code,
      errorBody?.details,
    );
    throw new ApiClientError(response.status, code, message, errorBody?.details);
  }

  if (!payload || !('data' in payload)) {
    throw new ApiClientError(500, 'INVALID_RESPONSE', 'Некоректна відповідь сервера');
  }

  return {
    data: payload.data,
    meta: payload.meta,
  };
}
