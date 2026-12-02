// HTTP contract shared by the Functions API and the app

// SWA overwrites the Authorization header on managed functions, so the token travels here
export const AUTH_TOKEN_HEADER = 'x-auth-token';

export interface AuthUser {
  username: string;
  completeName: string;
  activeUser: boolean;
}

export interface AppLinks {
  reservedAreaWebBaseUrl: string | null;
  offersUrl: string | null;
}

export interface SessionResponse {
  token: string;
  refreshToken: string;
  user: AuthUser;
  links: AppLinks;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RefreshTokenRequest {
  currentAccessToken: string;
  currentRefreshToken: string;
}

export interface RefreshTokenResponse {
  token: string;
  refreshToken: string;
  user: Omit<AuthUser, 'username'>;
  links: AppLinks;
}

export interface CustomerProfile {
  firstName: string | null;
  lastName: string | null;
  companyName: string | null;
  taxCode: string | null;
  accessEmail: string | null;
  isPerson: boolean;
}

export interface ApiErrorResponse {
  error: string;
}
