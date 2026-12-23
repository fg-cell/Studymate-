import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Radius, Spacing, useAppTheme } from '@/theme';

import { AnimatedIcon, type IconName } from './AnimatedIcon';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Props = {
  title: string;
  subtitle?: string;
  meta?: string;
  icon?: IconName;
  iconColor?: string;
  iconBackground?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  right?: ReactNode;
  highlighted?: boolean;
  accessibilityLabel?: string;
};

export function ListRow({
  title,
  subtitle,
  meta,
  icon,
  iconColor,
  iconBackground,
  leading,
  trailing,
  onPress,
  onLongPress,
  right,
  highlighted,
  accessibilityLabel,
}: Props) {
  const { colors } = useAppTheme();
  const content = (
    <View style={styles.row}>
      {leading ??
        (icon ? (
          <View
            style={[
              styles.iconBubble,
              { backgroundColor: iconBackground ?? colors.primarySoft },
            ]}>
            <AnimatedIcon name={icon} size={20} color={iconColor ?? colors.primary} />
          </View>
        ) : null)}
      <View style={styles.texts}>
        <AppText variant="subtitle" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="body" color={colors.textSecondary} numberOfLines={2} style={styles.bodyText}>
            {subtitle}
          </AppText>
        ) : null}
        {meta ? (
          <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
            {meta}
          </AppText>
        ) : null}
      </View>
      {trailing ?? right}
    </View>
  );

  if (!onPress && !onLongPress) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        {content}
      </View>
    );
  }

  return (
    <PressableScale
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      scaleTo={0.975}
      tilt={-0.35}
      style={[
        styles.container,
        {
          backgroundColor: highlighted ? colors.primarySoft : colors.surface,
          borderColor: highlighted ? colors.primary : colors.border,
        },
      ]}>
      {content}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconBubble: {
    width: 42,
    height: 42,
    borderRadius: Radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  bodyText: {
    fontSize: 13,
    lineHeight: 18,
  },
});
