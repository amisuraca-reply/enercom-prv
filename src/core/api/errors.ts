import { isAxiosError } from 'axios';

import type { ApiErrorResponse } from '@contracts/auth';

// Extracts the user-facing message produced by the Functions API
export function getApiErrorMessage(error: unknown, fallbackMessage: string): string {
  if (isAxiosError<ApiErrorResponse>(error)) {
    return error.response?.data?.error || fallbackMessage;
  }
  return fallbackMessage;
}
