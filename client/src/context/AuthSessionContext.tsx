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

const SESSION_STORAGE_KEY = '@anachi-kadai/auth-session';

export interface AuthSession {
  phone: string;
  lang: AppLang;
}

interface AuthSessionContextValue {
  session: AuthSession | null;
  isReady: boolean;
  loadError: string | null;
  retryLoad: () => void;
  saveSession: (session: AuthSession) => Promise<void>;
  clearSession: () => Promise<void>;
  setLanguage: (lang: AppLang) => Promise<void>;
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
        setSession(null);
        return;
      }

      let parsedSession: unknown;
      try {
        parsedSession = JSON.parse(savedSession);
      } catch {
        console.warn('Discarding malformed saved login session.');
        await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
        setSession(null);
        return;
      }

      if (!isAuthSession(parsedSession)) {
        console.warn('Discarding invalid saved login session.');
        await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
        setSession(null);
        return;
      }

      setSession(parsedSession);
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
    await AsyncStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify(nextSession)
    );
    setSession(nextSession);
  }, []);

  const clearSession = useCallback(async () => {
    await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
    setSession(null);
  }, []);

  const setLanguage = useCallback(
    async (lang: AppLang) => {
      if (!session) return;
      await saveSession({ ...session, lang });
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
    }),
    [
      session,
      isReady,
      loadError,
      retryLoad,
      saveSession,
      clearSession,
      setLanguage,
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
