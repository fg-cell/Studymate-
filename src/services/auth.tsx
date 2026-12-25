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
import { createUserDoc } from './cloud';
import { getFirebase, mapFirebaseUser } from './firebase';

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

/** Best-effort profile row in Convex. Never blocks sign-in. */
function syncUserDoc(user: AuthUser) {
  if (!user.email) return;
  createUserDoc(user.displayName ?? '', user.email).catch(() => {
    // Convex auth may still be connecting. Try once more shortly.
    setTimeout(() => {
      createUserDoc(user.displayName ?? '', user.email).catch(() => undefined);
    }, 2500);
  });
}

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
        const next = firebaseUser ? mapFirebaseUser(firebaseUser) : null;
        setUser(next);
        setInitializing(false);
        if (next) syncUserDoc(next);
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
          const next = mapFirebaseUser(credential.user);
          setUser(next);
          syncUserDoc(next);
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
          const next = mapFirebaseUser(result.user);
          setUser(next);
          syncUserDoc(next);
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
