import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Radius, Spacing, useAppTheme } from '@/theme';

import { AnimatedIcon, type IconName } from './AnimatedIcon';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Variant = 'primary' | 'gold' | 'secondary' | 'ghost' | 'danger';
type Size = 'md' | 'sm';

type Props = {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  rightIcon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  left?: ReactNode;
  style?: object;
  accessibilityLabel?: string;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  rightIcon,
  loading = false,
  disabled = false,
  fullWidth = true,
  left,
  style,
  accessibilityLabel,
}: Props) {
  const { colors } = useAppTheme();
  const isDisabled = disabled || loading;

  const palette: Record<Variant, { bg: string; fg: string; border: string }> = {
    primary: { bg: colors.primary, fg: colors.onPrimary, border: 'transparent' },
    gold: { bg: colors.goldStrong, fg: '#1B1405', border: 'transparent' },
    secondary: { bg: colors.surfaceSoft, fg: colors.text, border: colors.border },
    ghost: { bg: 'transparent', fg: colors.primary, border: 'transparent' },
    danger: { bg: colors.dangerSoft, fg: colors.danger, border: 'transparent' },
  };
  const tone = palette[variant];
  const isSmall = size === 'sm';

  return (
    <PressableScale
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      scaleTo={0.97}
      tilt={-0.4}
      style={[
        styles.button,
        isSmall && styles.small,
        {
          backgroundColor: tone.bg,
          borderColor: tone.border,
          opacity: isDisabled ? 0.55 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator size="small" color={tone.fg} />
      ) : (
        <View style={styles.row}>
          {left}
          {icon ? <AnimatedIcon name={icon} size={isSmall ? 16 : 18} color={tone.fg} /> : null}
          <AppText
            variant={isSmall ? 'label' : 'subtitle'}
            color={tone.fg}
            weight="700"
            style={styles.title}>
            {title}
          </AppText>
          {rightIcon ? <AnimatedIcon name={rightIcon} size={isSmall ? 16 : 18} color={tone.fg} /> : null}
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  small: {
    minHeight: 38,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.sm + 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  title: {
    letterSpacing: 0.1,
  },
});
