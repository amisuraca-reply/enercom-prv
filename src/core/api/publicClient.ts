import axios from 'axios';

import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '@/core/config/env';

// Unauthenticated client for auth endpoints (login, refresh, logout)
export const publicClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
});
