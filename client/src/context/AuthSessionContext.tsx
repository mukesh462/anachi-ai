import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { AppLang } from '@/data/nambaKadaiUiData';
import {
  authApi,
  customerApi,
  CustomerProfile,
  setAuthToken,
} from '@/services/apiClient';

const SESSION_STORAGE_KEY = '@anachi-kadai/auth-session';

export interface AuthSession {
  phone: string;
  lang: AppLang;
  token?: string;
  customer?: CustomerProfile;
}

interface AuthSessionContextValue {
  session: AuthSession | null;
  isReady: boolean;
  loadError: string | null;
  retryLoad: () => void;
  saveSession: (session: AuthSession) => Promise<void>;
  clearSession: () => Promise<void>;
  setLanguage: (lang: AppLang) => Promise<void>;
  refreshCustomer: () => Promise<CustomerProfile | null>;
  updateCustomerProfile: (payload: {
    name?: string;
    email?: string | null;
    preferredLang?: AppLang;
  }) => Promise<CustomerProfile | null>;
}

const AuthSessionContext = createContext<AuthSessionContextValue | undefined>(
  undefined
);

function isAuthSession(value: unknown): value is AuthSession {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.phone === 'string' &&
    (candidate.lang === 'en' || candidate.lang === 'ta')
  );
}

export function AuthSessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadSession = useCallback(async () => {
    try {
      const savedSession = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
      if (!savedSession) {
        setAuthToken(null);
        setSession(null);
        return;
      }

      let parsedSession: unknown;
      try {
        parsedSession = JSON.parse(savedSession);
      } catch {
        console.warn('Discarding malformed saved login session.');
        await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
        setAuthToken(null);
        setSession(null);
        return;
      }

      if (!isAuthSession(parsedSession)) {
        console.warn('Discarding invalid saved login session.');
        await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
        setAuthToken(null);
        setSession(null);
        return;
      }

      setAuthToken(parsedSession.token ?? null);
      setSession(parsedSession);

      if (parsedSession.token) {
        try {
          const freshCustomer = await authApi.getMe();
          const refreshedSession: AuthSession = {
            ...parsedSession,
            lang: freshCustomer.preferredLang || parsedSession.lang,
            customer: freshCustomer,
          };
          await AsyncStorage.setItem(
            SESSION_STORAGE_KEY,
            JSON.stringify(refreshedSession)
          );
          setSession(refreshedSession);
        } catch {
          // Keep locally cached session if backend is temporarily unreachable
        }
      }
    } catch (error) {
      console.error('Failed to restore the saved login session.', error);
      setLoadError('Unable to restore your saved sign-in. Please try again.');
    } finally {
      setIsReady(true);
    }
  }, []);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  const retryLoad = useCallback(() => {
    setIsReady(false);
    setLoadError(null);
    void loadSession();
  }, [loadSession]);

  const saveSession = useCallback(async (nextSession: AuthSession) => {
    setAuthToken(nextSession.token ?? null);
    await AsyncStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(nextSession)
    );
    setSession(nextSession);
  }, []);

  const clearSession = useCallback(async () => {
    const hadToken = Boolean(session?.token);
    setAuthToken(null);
    await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
    setSession(null);
    if (hadToken) {
      authApi.logout().catch(() => {
        // Ignore network errors on logout
      });
    }
  }, [session?.token]);

  const setLanguage = useCallback(
    async (lang: AppLang) => {
      if (!session) return;
      let updatedCustomer = session.customer;
      if (session.token) {
        try {
          updatedCustomer = await customerApi.updateLanguage(lang);
        } catch {
          // Fall back to local session update if offline
        }
      }
      await saveSession({
        ...session,
        lang,
        customer: updatedCustomer
          ? { ...updatedCustomer, preferredLang: lang }
          : updatedCustomer,
      });
    },
    [saveSession, session]
  );

  const refreshCustomer = useCallback(async () => {
    if (!session?.token) return null;
    const customer = await authApi.getMe();
    await saveSession({
      ...session,
      lang: customer.preferredLang || session.lang,
      customer,
    });
    return customer;
  }, [saveSession, session]);

  const updateCustomerProfile = useCallback(
    async (payload: {
      name?: string;
      email?: string | null;
      preferredLang?: AppLang;
    }) => {
      if (!session?.token) return null;
      const updated = await customerApi.updateProfile(payload);
      await saveSession({
        ...session,
        lang: updated.preferredLang || session.lang,
        customer: updated,
      });
      return updated;
    },
    [saveSession, session]
  );

  const value = useMemo(
    () => ({
      session,
      isReady,
      loadError,
      retryLoad,
      saveSession,
      clearSession,
      setLanguage,
      refreshCustomer,
      updateCustomerProfile,
    }),
    [
      session,
      isReady,
      loadError,
      retryLoad,
      saveSession,
      clearSession,
      setLanguage,
      refreshCustomer,
      updateCustomerProfile,
    ]
  );

  return (
    <AuthSessionContext.Provider value={value}>
      {children}
    </AuthSessionContext.Provider>
  );
}

export function useAuthSession() {
  const context = useContext(AuthSessionContext);
  if (!context) {
    throw new Error('useAuthSession must be used within AuthSessionProvider');
  }
  return context;
}
