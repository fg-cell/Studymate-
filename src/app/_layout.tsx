import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppBackground } from '@/components/ui/Background';
import { ToastProvider } from '@/components/ui/Toast';
import { AuthProvider, useAuth } from '@/services/auth';
import { ConvexBackendProvider } from '@/services/convexAuth';
import { configureNotifications, subscribeNotificationTaps } from '@/services/notifications';
import { SubscriptionProvider } from '@/services/subscription';
import { useAppTheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

function RootNavigator() {
  const { colors, isDark } = useAppTheme();
  const { user, initializing } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    configureNotifications();
  }, []);

  useEffect(() => {
    if (initializing) return;
    SplashScreen.hideAsync().catch(() => undefined);
  }, [initializing]);

  // Change only when the route group changes, not on every nested navigation.
  const group = segments[0];
  useEffect(() => {
    if (initializing) return;
    const inAuth = group === '(auth)';
    const isPublic = inAuth || group === 'demo';
    if (!user && !isPublic) {
      router.replace('/sign-in');
    } else if (user && inAuth) {
      router.replace('/');
    }
  }, [user, initializing, group, router]);

  useEffect(() => {
    return subscribeNotificationTaps((itemId) => {
      router.push(`/(tabs)/planner?focus=${encodeURIComponent(itemId)}`);
    });
  }, [router]);

  if (initializing) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.backgroundGradient[1] }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <>
      <AppBackground />
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: 'transparent' },
          animation: 'slide_from_right',
        }}>
        <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ConvexBackendProvider>
          <SubscriptionProvider>
            <ToastProvider>
              <RootNavigator />
            </ToastProvider>
          </SubscriptionProvider>
        </ConvexBackendProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
