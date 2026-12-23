import Constants, { ExecutionEnvironment } from 'expo-constants';
import { httpsCallable } from 'firebase/functions';
import { Platform } from 'react-native';

import { superwallConfig } from '@/config/env';

import { friendlyFunctionError } from './authErrors';
import { getFirebase } from './firebase';

export type CheckoutKind = 'subscription' | 'test';

/** Calls createCheckout (Stripe) and returns the hosted checkout URL. */
export async function createStripeCheckout(): Promise<string> {
  const fb = getFirebase();
  if (!fb) throw new Error('Firebase is not configured. Add Firebase keys to .env.');
  const callable = httpsCallable<{ kind?: CheckoutKind }, unknown>(fb.functions, 'createCheckout');
  try {
    const result = await callable({ kind: 'subscription' });
    const data = (result.data ?? {}) as Record<string, unknown>;
    const url = typeof data.url === 'string' ? data.url : '';
    if (!url) throw new Error('Checkout did not return a URL.');
    return url;
  } catch (error) {
    throw new Error(friendlyFunctionError(error));
  }
}

export function superwallKeyForPlatform(): string {
  if (Platform.OS === 'ios') return superwallConfig.iosKey;
  if (Platform.OS === 'android') return superwallConfig.androidKey;
  return '';
}

export function isExpoGo(): boolean {
  return Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
}

type SuperwallStore = {
  configure?: (apiKey: string) => Promise<void>;
  identify?: (userId: string) => Promise<void>;
  registerPlacement?: (placement: string) => Promise<void>;
};

export type SuperwallResult = { presented: boolean; reason?: string };

/**
 * Opens the Superwall paywall when a key is configured and the app is a
 * development/production build. Expo Go cannot load the native SDK.
 */
export async function presentSuperwallPaywall(uid: string | null): Promise<SuperwallResult> {
  const apiKey = superwallKeyForPlatform();
  if (!apiKey) return { presented: false, reason: 'no-key' };
  if (isExpoGo()) return { presented: false, reason: 'expo-go' };

  try {
    // Loaded only in native builds with a Superwall key so Expo Go keeps working.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('expo-superwall') as {
      useSuperwallStore?: { getState: () => SuperwallStore };
    };
    const state = mod.useSuperwallStore?.getState();
    if (!state?.configure || !state.registerPlacement) {
      return { presented: false, reason: 'unavailable' };
    }
    await state.configure(apiKey);
    if (uid && state.identify) await state.identify(uid);
    await state.registerPlacement(superwallConfig.placement);
    return { presented: true };
  } catch (error) {
    return {
      presented: false,
      reason: error instanceof Error ? error.message : 'Superwall could not open.',
    };
  }
}
