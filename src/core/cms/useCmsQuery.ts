import { useEffect, useEffectEvent, useState } from 'react';

import { getCmsErrorMessage } from '@/core/cms/errors';

interface SettledQuery<T> {
  key: string;
  data: T | null;
  errorMessage: string;
}

export interface CmsQueryState<T> {
  data: T | null;
  isLoading: boolean;
  errorMessage: string;
}

// Refetches only when queryKey changes; results for a stale key are ignored
export function useCmsQuery<T>(queryKey: string, fetcher: () => Promise<T>, fallbackMessage: string): CmsQueryState<T> {
  const [settled, setSettled] = useState<SettledQuery<T> | null>(null);

  const load = useEffectEvent(async (): Promise<SettledQuery<T>> => {
    try {
      return { key: queryKey, data: await fetcher(), errorMessage: '' };
    } catch (error) {
      return { key: queryKey, data: null, errorMessage: getCmsErrorMessage(error, fallbackMessage) };
    }
  });

  useEffect(() => {
    let isActive = true;
    void load().then((result) => {
      if (isActive) setSettled(result);
    });
    return () => {
      isActive = false;
    };
  }, [queryKey]);

  const isCurrent = settled?.key === queryKey;
  return {
    data: isCurrent ? settled.data : null,
    isLoading: !isCurrent,
    errorMessage: isCurrent ? settled.errorMessage : '',
  };
}
