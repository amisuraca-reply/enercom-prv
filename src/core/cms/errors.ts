import { ClientError, ServerError } from '@sanity/client';

export function getCmsErrorMessage(error: unknown, fallbackMessage: string): string {
  if (error instanceof ServerError) {
    return 'Contenuti temporaneamente non disponibili. Riprova più tardi.';
  }
  // ClientError means a broken query or config: a developer problem, not a user one
  if (error instanceof ClientError) {
    console.warn(error.message);
  }
  return fallbackMessage;
}
