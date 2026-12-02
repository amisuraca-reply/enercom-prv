import axios from 'axios';

import { getIamConfig } from '../config';

const IAM_TIMEOUT_MS = 10000;

// Common IAM envelope: status mirrors the HTTP code, message is user-facing Italian
export interface IamEnvelope<T> {
  data: T | null;
  status: number;
  message: string | null;
}

// "Dati di sessione" returned by login and refresh
export interface IamSession {
  token: string;
  tokenExpiration: string;
  refreshToken: string;
  activeUser: boolean;
  completeName: string;
  reservedAreaWebBaseUrl: string | null;
  offersUrl: string | null;
}

// Caller context forwarded to the IAM (per-IP rate limits, bearer for protected endpoints)
export interface IamCallContext {
  clientIp?: string;
  accessToken?: string;
}

async function callIam<T>(method: 'POST' | 'GET' | 'DELETE', path: string, body: unknown, callContext: IamCallContext) {
  const { baseUrl } = getIamConfig();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };

  if (callContext.clientIp) {
    headers['X-Forwarded-For'] = callContext.clientIp;
  }
  if (callContext.accessToken) {
    headers.Authorization = `Bearer ${callContext.accessToken}`;
  }

  const response = await axios.request<IamEnvelope<T>>({
    method,
    url: `${baseUrl}${path}`,
    data: body,
    headers,
    timeout: IAM_TIMEOUT_MS,
  });
  return response.data;
}

async function requireSession(envelopePromise: Promise<IamEnvelope<IamSession>>): Promise<IamSession> {
  const envelope = await envelopePromise;
  if (!envelope.data) {
    throw new Error('IAM returned an empty session payload.');
  }
  return envelope.data;
}

export function iamLogin(username: string, password: string, callContext: IamCallContext) {
  return requireSession(
    callIam<IamSession>('POST', '/api/authenticate/login', { Username: username, Password: password }, callContext),
  );
}

export function iamRefresh(accessToken: string, refreshToken: string, callContext: IamCallContext) {
  return requireSession(
    callIam<IamSession>(
      'POST',
      '/api/authenticate/refresh',
      { Token: accessToken, RefreshToken: refreshToken },
      callContext,
    ),
  );
}

export async function iamLogout(callContext: IamCallContext): Promise<void> {
  await callIam<null>('POST', '/api/authenticate/logout', undefined, callContext);
}
