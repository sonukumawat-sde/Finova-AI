import { createContext, useContext, useEffect, useRef, useState, ReactNode, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import AuthService, { User } from '@/services/auth';
import { clearAuth, AUTH_EXPIRED_EVENT } from '@/services/api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    currency?: User['currency'];
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState<boolean>(true);
  const authGenRef = useRef<number>(0);

  const refreshUser = useCallback(async () => {
    const gen = authGenRef.current;
    try {
      const profile = await AuthService.getMe();
      if (gen === authGenRef.current) setUser(profile);
    } catch {
      // Ignore stale boot failure if user completed login/register meanwhile
      if (gen === authGenRef.current) {
        clearAuth();
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    // Purge legacy JS-accessible JWT keys immediately on boot
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    refreshUser().finally(() => setLoading(false));
  }, [refreshUser]);

  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      queryClient.clear();
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, [queryClient]);

  const login = async (email: string, password: string) => {
    authGenRef.current += 1;
    const data = await AuthService.login({ email, password });
    setUser(data.user);
    queryClient.clear();
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    currency?: User['currency'];
  }) => {
    authGenRef.current += 1;
    const data = await AuthService.register(payload);
    setUser(data.user);
    queryClient.clear();
  };

  const logout = async () => {
    authGenRef.current += 1;
    await AuthService.logout();
    setUser(null);
    queryClient.clear();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
