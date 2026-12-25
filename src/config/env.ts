export const appEnv = (process.env.EXPO_PUBLIC_ENV ?? 'development').trim().toLowerCase();
export const isProduction = appEnv === 'production';
export const demoEnabled = !isProduction;

export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

/** Convex deployment URL, for example https://happy-animal-123.convex.cloud */
export const convexUrl = (process.env.EXPO_PUBLIC_CONVEX_URL ?? '').trim();
export const isConvexConfigured = /^https?:\/\//.test(convexUrl);

export const googleClientIds = {
  web: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '',
  android: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? '',
  ios: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '',
};

export function isGoogleConfigured(): boolean {
  return Boolean(googleClientIds.web || googleClientIds.android || googleClientIds.ios);
}

export const GOOGLE_CREDENTIALS_URL = 'https://console.cloud.google.com/apis/credentials';
