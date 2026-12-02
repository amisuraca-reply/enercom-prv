// Native: one JS runtime per app, the in-process promise in authService is enough
export function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  return task();
}
