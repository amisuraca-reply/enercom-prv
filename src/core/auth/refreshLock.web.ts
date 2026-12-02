const REFRESH_LOCK_NAME = 'wott-token-refresh';

// Web: serialize refreshes across tabs; a parallel refresh with the same pair
// is treated by the IAM as token reuse and closes every session of the user
export function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request(REFRESH_LOCK_NAME, task);
  }
  return task();
}
