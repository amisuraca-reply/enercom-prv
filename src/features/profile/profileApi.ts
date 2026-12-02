import type { CustomerProfile } from '@contracts/auth';

import { apiClient } from '@/core/api/apiClient';

export async function getProfile(): Promise<CustomerProfile> {
  const { data } = await apiClient.get<CustomerProfile>('/api/get-profile');
  return data;
}
