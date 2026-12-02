import type { AppLinks, AuthUser } from '@contracts/auth';

import { secureStorage } from '@/core/storage/secureStorage';

export interface Session {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
  links: AppLinks;
}

type SessionListener = (session: Session | null) => void;

const ACCESS_TOKEN_KEY = 'wott_access_token';
const REFRESH_TOKEN_KEY = 'wott_refresh_token';
const USER_KEY = 'wott_user';
const LINKS_KEY = 'wott_links';

const EMPTY_LINKS: AppLinks = { reservedAreaWebBaseUrl: null, offersUrl: null };

// In-memory copy so HTTP interceptors can read tokens synchronously
let currentSession: Session | null = null;
const listeners = new Set<SessionListener>();

function notify() {
  listeners.forEach((listener) => listener(currentSession));
}

export function getSession(): Session | null {
  return currentSession;
}

export function subscribeSession(listener: SessionListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Reads the persisted session (also picks up tokens rotated by another tab)
export async function loadSession(): Promise<Session | null> {
  try {
    const [accessToken, refreshToken, userJson, linksJson] = await Promise.all([
      secureStorage.getItem(ACCESS_TOKEN_KEY),
      secureStorage.getItem(REFRESH_TOKEN_KEY),
      secureStorage.getItem(USER_KEY),
      secureStorage.getItem(LINKS_KEY),
    ]);
    currentSession =
      accessToken && refreshToken && userJson
        ? {
            accessToken,
            refreshToken,
            user: JSON.parse(userJson) as AuthUser,
            links: linksJson ? (JSON.parse(linksJson) as AppLinks) : EMPTY_LINKS,
          }
        : null;
  } catch {
    currentSession = null;
  }
  notify();
  return currentSession;
}

export async function saveSession(session: Session): Promise<void> {
  currentSession = session;
  await Promise.all([
    secureStorage.setItem(ACCESS_TOKEN_KEY, session.accessToken),
    secureStorage.setItem(REFRESH_TOKEN_KEY, session.refreshToken),
    secureStorage.setItem(USER_KEY, JSON.stringify(session.user)),
    secureStorage.setItem(LINKS_KEY, JSON.stringify(session.links)),
  ]);
  notify();
}

export async function clearSession(): Promise<void> {
  currentSession = null;
  await Promise.all([
    secureStorage.removeItem(ACCESS_TOKEN_KEY),
    secureStorage.removeItem(REFRESH_TOKEN_KEY),
    secureStorage.removeItem(USER_KEY),
    secureStorage.removeItem(LINKS_KEY),
  ]);
  notify();
}
