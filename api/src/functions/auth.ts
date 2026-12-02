import { app, type HttpRequest, type HttpResponseInit, type InvocationContext } from '@azure/functions';

import type {
  LoginRequest,
  RefreshTokenRequest,
  RefreshTokenResponse,
  SessionResponse,
} from '../contracts/auth';
import { type IamSession, iamLogin, iamLogout, iamRefresh } from '../services/iamClient';
import { errorResponse, getCallContext, iamErrorResponse, readAccessToken, readJson } from '../shared/http';

const SESSION_ENDED_MESSAGE = 'Sessione scaduta. Effettua di nuovo l’accesso.';

function toSessionResponse(session: IamSession, username: string): SessionResponse {
  return {
    token: session.token,
    refreshToken: session.refreshToken,
    user: { username, completeName: session.completeName, activeUser: session.activeUser },
    links: { reservedAreaWebBaseUrl: session.reservedAreaWebBaseUrl, offersUrl: session.offersUrl },
  };
}

// POST /api/login
async function login(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  const body = await readJson<LoginRequest>(request);
  if (!body?.username || !body.password) {
    return errorResponse(400, 'Credenziali non valide o incomplete.');
  }

  try {
    const session = await iamLogin(body.username, body.password, getCallContext(request));
    return { status: 200, jsonBody: toSessionResponse(session, body.username.toLowerCase()) };
  } catch (error) {
    return iamErrorResponse(error, context, { fallbackMessage: 'Credenziali errate o utente non autorizzato.' });
  }
}

// POST /api/refresh-token
async function refreshToken(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  const body = await readJson<RefreshTokenRequest>(request);
  if (!body?.currentAccessToken || !body.currentRefreshToken) {
    return errorResponse(400, 'Parametri di rinnovo (token o refreshToken) mancanti.');
  }

  try {
    const session = await iamRefresh(body.currentAccessToken, body.currentRefreshToken, getCallContext(request));
    const jsonBody: RefreshTokenResponse = {
      token: session.token,
      refreshToken: session.refreshToken,
      user: { completeName: session.completeName, activeUser: session.activeUser },
      links: { reservedAreaWebBaseUrl: session.reservedAreaWebBaseUrl, offersUrl: session.offersUrl },
    };
    return { status: 200, jsonBody };
  } catch (error) {
    // 401 and 404 both mean the session is over; 500/429/503 keep the pair valid for a retry
    return iamErrorResponse(error, context, {
      fallbackMessage: 'Impossibile rinnovare la sessione.',
      overrides: {
        401: { status: 401, message: SESSION_ENDED_MESSAGE },
        404: { status: 401, message: SESSION_ENDED_MESSAGE },
      },
    });
  }
}

// POST /api/logout (idempotent on the IAM side)
async function logout(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  const accessToken = readAccessToken(request);
  if (!accessToken) {
    return errorResponse(401, 'Utente non loggato');
  }

  try {
    await iamLogout(getCallContext(request, accessToken));
    return { status: 204 };
  } catch (error) {
    return iamErrorResponse(error, context, { fallbackMessage: 'Logout non riuscito.' });
  }
}

app.http('login', { methods: ['POST'], authLevel: 'anonymous', handler: login });
app.http('refresh-token', { methods: ['POST'], authLevel: 'anonymous', handler: refreshToken });
app.http('logout', { methods: ['POST'], authLevel: 'anonymous', handler: logout });
