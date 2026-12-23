import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';

import { isFirebaseConfigured } from '@/config/env';
import type { AuthUser } from '@/types';

import { authErrorMessage } from './authErrors';
import { createUserDoc, mapFirebaseUser } from './cloud';
import { getFirebase } from './firebase';

type AuthContextValue = {
  user: AuthUser | null;
  initializing: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signInWithGoogleIdToken: (idToken: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  // Stay in the loading state only while Firebase can report an auth state.
  const [initializing, setInitializing] = useState(() => isFirebaseConfigured);

  useEffect(() => {
    const fb = getFirebase();
    if (!fb) return;
    const unsubscribe = onAuthStateChanged(
      fb.auth,
      (firebaseUser) => {
        setUser(firebaseUser ? mapFirebaseUser(firebaseUser) : null);
        setInitializing(false);
      },
      () => {
        setUser(null);
        setInitializing(false);
      }
    );
    return unsubscribe;
  }, []);

  const requireAuth = useCallback(() => {
    const fb = getFirebase();
    if (!fb) {
      throw new Error('Firebase is not configured. Add your Firebase keys to .env.');
    }
    return fb.auth;
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const auth = requireAuth();
      try {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } catch (error) {
        throw new Error(authErrorMessage(error));
      }
    },
    [requireAuth]
  );

  const signUp = useCallback(
    async (name: string, email: string, password: string) => {
      const auth = requireAuth();
      try {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (credential.user) {
          await updateProfile(credential.user, { displayName: name.trim() });
          setUser(mapFirebaseUser(credential.user));
          // Best-effort profile document. Local profile saving never depends on this.
          createUserDoc(credential.user.uid, name.trim(), email.trim()).catch(() => undefined);
        }
      } catch (error) {
        throw new Error(authErrorMessage(error));
      }
    },
    [requireAuth]
  );

  const signOut = useCallback(async () => {
    const auth = requireAuth();
    await firebaseSignOut(auth);
  }, [requireAuth]);

  const resetPassword = useCallback(
    async (email: string) => {
      const auth = requireAuth();
      try {
        await sendPasswordResetEmail(auth, email.trim());
      } catch (error) {
        throw new Error(authErrorMessage(error));
      }
    },
    [requireAuth]
  );

  const signInWithGoogleIdToken = useCallback(
    async (idToken: string) => {
      const auth = requireAuth();
      try {
        const credential = GoogleAuthProvider.credential(idToken);
        const result = await signInWithCredential(auth, credential);
        if (result.user) {
          setUser(mapFirebaseUser(result.user));
        }
      } catch (error) {
        throw new Error(authErrorMessage(error));
      }
    },
    [requireAuth]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      initializing,
      configured: isFirebaseConfigured,
      signIn,
      signUp,
      signOut,
      resetPassword,
      signInWithGoogleIdToken,
    }),
    [user, initializing, signIn, signUp, signOut, resetPassword, signInWithGoogleIdToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
