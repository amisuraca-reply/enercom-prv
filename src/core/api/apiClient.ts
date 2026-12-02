import axios, { type InternalAxiosRequestConfig, isAxiosError } from 'axios';

import { AUTH_TOKEN_HEADER } from '@contracts/auth';

import { getValidAccessToken, refreshAccessToken } from '@/core/auth/authService';
import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '@/core/config/env';

type RetriableRequestConfig = InternalAxiosRequestConfig & { _retry?: boolean };

// Authenticated client for business endpoints: sends the token, refreshes before expiry and once on 401
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
});

apiClient.interceptors.request.use(async (config) => {
  const accessToken = await getValidAccessToken();
  if (accessToken) {
    config.headers.set(AUTH_TOKEN_HEADER, accessToken);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    const originalRequest = isAxiosError(error) ? (error.config as RetriableRequestConfig | undefined) : undefined;
    const isUnauthorized = isAxiosError(error) && error.response?.status === 401;

    if (!isUnauthorized || !originalRequest || originalRequest._retry) {
      throw error;
    }

    originalRequest._retry = true;
    // If the session is over it gets cleared and the router falls back to login
    const accessToken = await refreshAccessToken();
    originalRequest.headers.set(AUTH_TOKEN_HEADER, accessToken);
    return apiClient(originalRequest);
  },
);
