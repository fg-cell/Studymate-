import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import type { Auth, User } from 'firebase/auth';
import { Platform } from 'react-native';

import { firebaseConfig, isFirebaseConfigured } from '@/config/env';

export type FirebaseServices = {
  app: FirebaseApp;
  auth: Auth;
};

let cached: FirebaseServices | null = null;

type ReactNativeAuthModule = typeof FirebaseAuth & {
  getReactNativePersistence?: (storage: unknown) => FirebaseAuth.Persistence;
};

/** Firebase is used for sign-in only. Data and server code live in Convex. */
export function getFirebase(): FirebaseServices | null {
  if (!isFirebaseConfigured) return null;
  if (cached) return cached;

  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

  let auth: Auth;
  if (Platform.OS === 'web') {
    auth = FirebaseAuth.getAuth(app);
  } else {
    try {
      // The React Native build of Firebase Auth exports getReactNativePersistence.
      // It is read from the namespace so the web bundle still loads.
      const rnAuth = FirebaseAuth as ReactNativeAuthModule;
      const persistence = rnAuth.getReactNativePersistence?.(AsyncStorage);
      auth = persistence
        ? FirebaseAuth.initializeAuth(app, { persistence })
        : FirebaseAuth.getAuth(app);
    } catch {
      // Already initialized by a hot reload, or persistence is unavailable.
      auth = FirebaseAuth.getAuth(app);
    }
  }

  cached = { app, auth };
  return cached;
}

export function mapFirebaseUser(user: User): { uid: string; email: string; displayName?: string; photoURL?: string } {
  return {
    uid: user.uid,
    email: user.email ?? '',
    displayName: user.displayName ?? undefined,
    photoURL: user.photoURL ?? undefined,
  };
}

export function isFirebasePermissionError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String((error as { code?: unknown }).code) : '';
  const message = error instanceof Error ? error.message : '';
  return code.includes('permission-denied') || /insufficient permissions/i.test(message);
}

export function errorMessage(error: unknown, fallback = 'Something went wrong. Try again.'): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error) return error;
  return fallback;
}
