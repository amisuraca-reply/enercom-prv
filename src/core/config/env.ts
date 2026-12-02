// Empty on web: requests go to same-origin /api (Azure SWA). Required on native.
export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? '';

export const REQUEST_TIMEOUT_MS = 15000;

// Sanity CMS: public dataset read from the CDN, no token in the app
export const SANITY_PROJECT_ID = process.env.EXPO_PUBLIC_SANITY_PROJECT_ID ?? '';
export const SANITY_DATASET = process.env.EXPO_PUBLIC_SANITY_DATASET ?? 'production';
// Pinned on purpose: bump only after reading the Sanity API changelog
export const SANITY_API_VERSION = process.env.EXPO_PUBLIC_SANITY_API_VERSION ?? '2024-01-01';
