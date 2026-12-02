import { isAxiosError } from 'axios';

import {
  AUTH_TOKEN_HEADER,
  type LoginRequest,
  type RefreshTokenRequest,
  type RefreshTokenResponse,
  type SessionResponse,
} from '@contracts/auth';

import { publicClient } from '@/core/api/publicClient';
import { getTokenExpiryMs } from '@/core/auth/jwt';
import { withRefreshLock } from '@/core/auth/refreshLock';
import { clearSession, getSession, loadSession, saveSession } from '@/core/auth/sessionStore';

// Refresh a bit before the 30 min expiry (IAM applies zero clock skew)
const REFRESH_MARGIN_MS = 60 * 1000;

// Shared by concurrent callers so only one refresh hits the IAM (tokens rotate)
let refreshPromise: Promise<string> | null = null;

function toSession(data: SessionResponse) {
  return { accessToken: data.token, refreshToken: data.refreshToken, user: data.user, links: data.links };
}

export async function login(username: string, password: string): Promise<void> {
  const payload: LoginRequest = { username, password };
  const { data } = await publicClient.post<SessionResponse>('/api/login', payload);
  await saveSession(toSession(data));
}

export async function logout(): Promise<void> {
  const accessToken = getSession()?.accessToken;
  // Clear locally first: the UI must not wait for the network
  await clearSession();
  if (!accessToken) return;
  try {
    await publicClient.post('/api/logout', undefined, { headers: { [AUTH_TOKEN_HEADER]: accessToken } });
  } catch {
    // Best effort: the refresh token is gone locally and the access token expires within 30 min
  }
}

// Returns a usable access token, refreshing proactively when it is about to expire
export async function getValidAccessToken(): Promise<string | null> {
  const session = getSession();
  if (!session) return null;

  const expiresAt = getTokenExpiryMs(session.accessToken);
  if (expiresAt !== null && expiresAt - Date.now() < REFRESH_MARGIN_MS) {
    try {
      return await refreshAccessToken();
    } catch {
      return getSession()?.accessToken ?? null;
    }
  }
  return session.accessToken;
}

export function refreshAccessToken(): Promise<string> {
  refreshPromise ??= rotateTokens().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

// 400/401 from refresh mean the pair is unusable; other errors leave it valid for a retry
function isSessionEnded(error: unknown): boolean {
  return isAxiosError(error) && (error.response?.status === 400 || error.response?.status === 401);
}

async function rotateTokens(): Promise<string> {
  const startingRefreshToken = getSession()?.refreshToken;

  return withRefreshLock(async () => {
    // Another tab may have rotated the pair while we waited for the lock
    const session = await loadSession();
    if (!session) {
      throw new Error('No active session to refresh.');
    }
    if (session.refreshToken !== startingRefreshToken) {
      return session.accessToken;
    }

    try {
      const payload: RefreshTokenRequest = {
        currentAccessToken: session.accessToken,
        currentRefreshToken: session.refreshToken,
      };
      const { data } = await publicClient.post<RefreshTokenResponse>('/api/refresh-token', payload);
      await saveSession({
        accessToken: data.token,
        refreshToken: data.refreshToken,
        user: { ...session.user, ...data.user },
        links: data.links,
      });
      return data.token;
    } catch (error) {
      if (isSessionEnded(error)) {
        await clearSession();
      }
      throw error;
    }
  });
}
