import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import type { AuthUser } from '@contracts/auth';

import * as authService from '@/core/auth/authService';
import { loadSession, subscribeSession } from '@/core/auth/sessionStore';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Mirrors sessionStore into React state; the session itself lives outside React
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeSession((session) => setUser(session?.user ?? null));
    loadSession().finally(() => setIsLoading(false));
    return unsubscribe;
  }, []);

  const value: AuthContextValue = {
    user,
    isLoading,
    login: authService.login,
    logout: authService.logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider.');
  }
  return context;
}
