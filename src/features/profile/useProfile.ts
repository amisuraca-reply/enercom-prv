import { useEffect, useState } from 'react';

import type { CustomerProfile } from '@contracts/auth';

import { getApiErrorMessage } from '@/core/api/errors';
import { getProfile } from '@/features/profile/profileApi';

interface ProfileState {
  profile: CustomerProfile | null;
  isLoading: boolean;
  errorMessage: string;
}

export function useProfile(): ProfileState {
  const [state, setState] = useState<ProfileState>({ profile: null, isLoading: true, errorMessage: '' });

  useEffect(() => {
    let isActive = true;

    getProfile()
      .then((profile) => {
        if (isActive) setState({ profile, isLoading: false, errorMessage: '' });
      })
      .catch((error: unknown) => {
        if (isActive) {
          setState({
            profile: null,
            isLoading: false,
            errorMessage: getApiErrorMessage(error, 'Impossibile caricare il profilo.'),
          });
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  return state;
}
