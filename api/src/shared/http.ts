import type { HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { isAxiosError } from 'axios';

import { AUTH_TOKEN_HEADER, type ApiErrorResponse } from '../contracts/auth';
import type { IamCallContext, IamEnvelope } from '../services/iamClient';

export function errorResponse(status: number, message: string): HttpResponseInit {
  const jsonBody: ApiErrorResponse = { error: message };
  return { status, jsonBody };
}

// Parses a JSON body, returning null on malformed input
export async function readJson<T>(request: HttpRequest): Promise<Partial<T> | null> {
  try {
    return (await request.json()) as Partial<T>;
  } catch {
    return null;
  }
}

export function readAccessToken(request: HttpRequest): string | null {
  return request.headers.get(AUTH_TOKEN_HEADER);
}

// Original caller IP (set by SWA), forwarded so IAM rate limits apply per user
export function getCallContext(request: HttpRequest, accessToken?: string): IamCallContext {
  const clientIp = request.headers.get('x-forwarded-for') ?? request.headers.get('x-client-ip') ?? undefined;
  return { clientIp, accessToken };
}

interface IamErrorOptions {
  fallbackMessage: string;
  // Overrides the status/message for specific upstream codes
  overrides?: Partial<Record<number, { status: number; message: string }>>;
}

// Maps upstream IAM failures to API responses, keeping the IAM user-facing message
export function iamErrorResponse(error: unknown, context: InvocationContext, options: IamErrorOptions): HttpResponseInit {
  if (isAxiosError<IamEnvelope<unknown>>(error)) {
    if (error.response) {
      const status = error.response.data?.status ?? error.response.status;
      context.warn(`IAM error (${status}).`);

      const override = options.overrides?.[status];
      if (override) {
        return errorResponse(override.status, override.message);
      }
      return errorResponse(status, error.response.data?.message || options.fallbackMessage);
    }

    context.error('IAM unreachable (timeout or network error).');
    return errorResponse(503, 'Servizio di autenticazione aziendale momentaneamente non disponibile.');
  }

  context.error('Unexpected backend error:', error);
  return errorResponse(500, "Errore interno del server durante l'elaborazione.");
}
