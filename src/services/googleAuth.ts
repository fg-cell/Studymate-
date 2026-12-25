import type { AuthSessionResult } from 'expo-auth-session';
import * as Google from 'expo-auth-session/providers/google';
import { Platform } from 'react-native';

import { googleClientIds, isGoogleConfigured } from '@/config/env';

// expo-auth-session throws on the first render when the client id for the
// current platform is undefined. Use a placeholder when Google is not set up.
// The sign-in button checks `configured` before it starts the Google flow.
const PLACEHOLDER_CLIENT_ID = 'studymate-google-not-configured';

function platformClientId(): string | null {
  if (Platform.OS === 'android') return googleClientIds.android || googleClientIds.web || null;
  if (Platform.OS === 'ios') return googleClientIds.ios || googleClientIds.web || null;
  return googleClientIds.web || null;
}

export function useGoogleAuth() {
  const clientId = platformClientId() ?? PLACEHOLDER_CLIENT_ID;
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId,
    webClientId: clientId,
    androidClientId: clientId,
    iosClientId: clientId,
    scopes: ['openid', 'profile', 'email'],
  });

  return {
    configured: isGoogleConfigured() && clientId !== PLACEHOLDER_CLIENT_ID,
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
