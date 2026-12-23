import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Radius, Shadows, Spacing, useAppTheme } from '@/theme';

import { AnimatedIcon, type IconName } from './AnimatedIcon';
import { AppText } from './AppText';

export type ToastTone = 'info' | 'success' | 'error';

type ToastContextValue = {
  show: (message: string, tone?: ToastTone) => void;
};

const ToastContext = createContext<ToastContextValue>({ show: () => undefined });

export function useToast() {
  return useContext(ToastContext);
}

type ToastState = { message: string; tone: ToastTone; key: number };

export function ToastProvider({ children }: { children: ReactNode }) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((message: string, tone: ToastTone = 'info') => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ message, tone, key: Date.now() });
    timer.current = setTimeout(() => setToast(null), 3800);
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  const icon: IconName = toast?.tone === 'error' ? 'alert-circle' : toast?.tone === 'success' ? 'checkmark-circle' : 'information-circle';
  const accent =
    toast?.tone === 'error' ? colors.danger : toast?.tone === 'success' ? colors.success : colors.primary;

  return (
    <ToastContext.Provider value={value}>
      <View style={styles.flex}>
        {children}
        {toast ? (
          <View pointerEvents="none" style={[styles.overlay, { top: insets.top + Spacing.sm }]}>
            <Animated.View
              key={toast.key}
              entering={FadeInUp.springify().damping(16)}
              exiting={FadeOutUp.duration(180)}
              style={[
                styles.toast,
                Shadows.floating,
                { backgroundColor: colors.surface, borderColor: accent + '55' },
              ]}
              accessibilityLiveRegion="polite">
              <AnimatedIcon name={icon} size={20} color={accent} />
              <AppText variant="body" style={styles.text}>
                {toast.message}
              </AppText>
            </Animated.View>
          </View>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    zIndex: 1000,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    maxWidth: 560,
    width: '100%',
  },
  text: {
    flex: 1,
  },
});
