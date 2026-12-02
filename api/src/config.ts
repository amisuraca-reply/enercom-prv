export interface IamConfig {
  // Tenant-specific host, e.g. https://<tenant-host> (the tenant is resolved from it)
  baseUrl: string;
}

export function getIamConfig(): IamConfig {
  const baseUrl = process.env.IAM_API_URL;

  if (!baseUrl) {
    throw new Error('Missing IAM_API_URL app setting.');
  }

  return { baseUrl: baseUrl.replace(/\/+$/, '') };
}
