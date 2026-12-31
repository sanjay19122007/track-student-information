import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, logOut, signInWithGoogle } from '../lib/firebase';
import { authApi, extractApiError } from '../services/api';
import type { AdminUser } from '../types';

interface AuthContextValue {
  firebaseUser: User | null;
  admin: AdminUser | null;
  loading: boolean;
  error: string | null;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAdminProfile = useCallback(async (user: User | null) => {
    if (!user) {
      setAdmin(null);
      return;
    }
    try {
      const profile = await authApi.me();
      setAdmin(profile);
      setError(null);
    } catch (err) {
      setAdmin(null);
      setError(extractApiError(err, 'Unable to verify administrator access.'));
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setLoading(true);
      setFirebaseUser(user);
      if (user) {
        await loadAdminProfile(user);
      } else {
        setAdmin(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [loadAdminProfile]);

  const signIn = useCallback(async () => {
    setError(null);
    try {
      const result = await signInWithGoogle();
      setFirebaseUser(result.user);
      await loadAdminProfile(result.user);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      setError(extractApiError(err, 'Sign-in failed. Please try again.'));
    }
  }, [loadAdminProfile]);

  const handleSignOut = useCallback(async () => {
    setError(null);
    await logOut();
    setFirebaseUser(null);
    setAdmin(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadAdminProfile(auth.currentUser);
  }, [loadAdminProfile]);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        admin,
        loading,
        error,
        signIn,
        signOut: handleSignOut,
        refreshProfile,
        clearError: () => setError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
