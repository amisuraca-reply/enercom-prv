import { createClient } from '@sanity/client';

import { REQUEST_TIMEOUT_MS, SANITY_API_VERSION, SANITY_DATASET, SANITY_PROJECT_ID } from '@/core/config/env';

// Single read-only client: published documents from the CDN, no token
export const sanityClient = createClient({
  projectId: SANITY_PROJECT_ID,
  dataset: SANITY_DATASET,
  apiVersion: SANITY_API_VERSION,
  useCdn: true,
  perspective: 'published',
  timeout: REQUEST_TIMEOUT_MS,
});
