import { app, type HttpRequest, type HttpResponseInit, type InvocationContext } from '@azure/functions';

import type { CustomerProfile } from '../contracts/auth';
import { errorResponse, readAccessToken } from '../shared/http';
import { decodeJwtPayload, getClaim, isJwtExpired } from '../shared/jwt';

const NOT_LOGGED_MESSAGE = 'Utente non loggato';

function readString(source: Record<string, unknown>, name: string): string | null {
  const value = getClaim(source, name);
  return typeof value === 'string' && value.length > 0 ? value : null;
}

// GET /api/get-profile
// The IAM exposes no profile endpoint: data comes from the token's LoggedUser claim.
// Expiry is checked so an expired token yields 401 and the app refreshes.
async function getProfile(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  const accessToken = readAccessToken(request);
  const payload = accessToken ? decodeJwtPayload(accessToken) : null;

  if (!payload || isJwtExpired(payload)) {
    return errorResponse(401, NOT_LOGGED_MESSAGE);
  }

  const rawUser = getClaim(payload, 'LoggedUser');
  let loggedUser: Record<string, unknown> | null = null;
  try {
    const parsed: unknown = typeof rawUser === 'string' ? JSON.parse(rawUser) : rawUser;
    loggedUser = parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    loggedUser = null;
  }

  if (!loggedUser) {
    context.warn('Token has no readable LoggedUser claim.');
    return errorResponse(401, NOT_LOGGED_MESSAGE);
  }

  const jsonBody: CustomerProfile = {
    firstName: readString(loggedUser, 'firstName'),
    lastName: readString(loggedUser, 'lastName'),
    companyName: readString(loggedUser, 'companyName'),
    taxCode: readString(loggedUser, 'taxCode'),
    accessEmail: readString(loggedUser, 'accessEmail'),
    isPerson: getClaim(loggedUser, 'isPerson') === true,
  };
  return { status: 200, jsonBody };
}

app.http('get-profile', { methods: ['GET'], authLevel: 'anonymous', handler: getProfile });
