import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export type ApiErrorBody = {
  error: { code: string; message: string; requestId: string; details?: Record<string, unknown> };
};

export class ApiException extends Error {
  constructor(public status: number, public code: string, message: string, public details?: Record<string, unknown>) {
    super(message);
  }
}

export function requestId(request: Request) {
  return request.headers.get('x-request-id')?.slice(0, 128) || randomUUID();
}

export function apiError(error: unknown, id: string) {
  let normalized: ApiException;
  if (error instanceof ApiException) normalized = error;
  else if (error instanceof ZodError) normalized = new ApiException(422, 'VALIDATION_ERROR', 'Request validation failed.', { issues: error.issues.map(({ path, code }) => ({ path: path.join('.'), code })) });
  else if (error instanceof SyntaxError) normalized = new ApiException(400, 'INVALID_JSON', 'Request body is not valid JSON.');
  else {
    const message = error instanceof Error ? error.message : '';
    const mapping: Record<string, [number, string]> = {
      PROJECT_LIMIT_REACHED: [409, 'PROJECT_LIMIT_REACHED'], DAILY_GENERATION_LIMIT: [429, 'DAILY_GENERATION_LIMIT'],
      IDEMPOTENCY_CONFLICT: [409, 'IDEMPOTENCY_CONFLICT'], PROJECT_NOT_FOUND: [404, 'PROJECT_NOT_FOUND'],
    };
    const match = Object.keys(mapping).find((key) => message.includes(key));
    normalized = match ? new ApiException(mapping[match][0], mapping[match][1], match.replaceAll('_', ' ').toLowerCase() + '.') : new ApiException(500, 'INTERNAL_ERROR', 'The request could not be completed.');
  }
  return NextResponse.json<ApiErrorBody>({ error: { code: normalized.code, message: normalized.message, requestId: id, ...(normalized.details ? { details: normalized.details } : {}) } }, { status: normalized.status, headers: { 'x-request-id': id, 'cache-control': 'no-store' } });
}

export function apiJson<T>(body: T, status: number, id: string) {
  return NextResponse.json(body, { status, headers: { 'x-request-id': id, 'cache-control': 'no-store' } });
}
