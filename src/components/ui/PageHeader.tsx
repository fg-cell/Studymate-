import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Radius, Spacing, useAppTheme } from '@/theme';

import { AnimatedIcon } from './AnimatedIcon';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Props = {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  showBack?: boolean;
  onBack?: () => void;
};

export function PageHeader({ title, subtitle, right, showBack = true, onBack }: Props) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.header}>
      {showBack ? (
        <PressableScale
          onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          scaleTo={0.9}
          tilt={-4}
          style={[styles.backButton, { backgroundColor: colors.surfaceTranslucent, borderColor: colors.border }]}>
          <AnimatedIcon name="chevron-back" size={22} color={colors.text} />
        </PressableScale>
      ) : null}
      <View style={styles.titles}>
        <AppText variant="title" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.xl,
    marginTop: Spacing.xs,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  titles: {
    flex: 1,
    gap: 2,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
});
