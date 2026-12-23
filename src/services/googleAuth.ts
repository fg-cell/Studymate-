import type { AuthSessionResult } from 'expo-auth-session';
import * as Google from 'expo-auth-session/providers/google';

import { googleClientIds, isGoogleConfigured } from '@/config/env';

export function useGoogleAuth() {
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: googleClientIds.web || undefined,
    webClientId: googleClientIds.web || undefined,
    androidClientId: googleClientIds.android || undefined,
    iosClientId: googleClientIds.ios || undefined,
    scopes: ['openid', 'profile', 'email'],
  });

  return {
    configured: isGoogleConfigured(),
    request,
    response,
    promptAsync,
  };
}

export function googleIdTokenFromResponse(response: AuthSessionResult | null): string | null {
  if (!response || response.type !== 'success') return null;
  const token = response.params?.id_token;
  return typeof token === 'string' && token.length > 0 ? token : null;
}

export type { AuthSessionResult };
