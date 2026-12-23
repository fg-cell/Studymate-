import { StyleSheet } from 'react-native';

import { Radius, Spacing, useAppTheme } from '@/theme';

import { AnimatedIcon, type IconName } from './AnimatedIcon';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  gold?: boolean;
};

export function Chip({ label, selected = false, onPress, icon, gold = false }: Props) {
  const { colors } = useAppTheme();
  const activeBg = gold ? colors.goldStrong : colors.primary;
  const activeText = gold ? '#1B1405' : colors.onPrimary;

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      scaleTo={0.93}
      tilt={-1.5}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? activeBg : colors.surface,
          borderColor: selected ? activeBg : colors.border,
        },
      ]}>
      {icon ? <AnimatedIcon name={icon} size={14} color={selected ? activeText : colors.textSecondary} /> : null}
      <AppText variant="label" color={selected ? activeText : colors.textSecondary} weight="600">
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
