import { StyleSheet } from 'react-native';

import { BottomInset, Radius, Shadows, useAppTheme } from '@/theme';

import { AnimatedIcon, type IconName } from './AnimatedIcon';
import { PressableScale } from './PressableScale';

type Props = {
  onPress: () => void;
  icon?: IconName;
  label?: string;
  bottom?: number;
  accessibilityLabel?: string;
};

export function Fab({ onPress, icon = 'add', label, bottom, accessibilityLabel }: Props) {
  const { colors } = useAppTheme();
  const isExtended = Boolean(label);

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label ?? 'Add'}
      scaleTo={0.9}
      tilt={-3}
      liftTo={-2}
      style={[
        styles.fab,
        Shadows.floating,
        {
          backgroundColor: colors.primary,
          bottom: bottom ?? BottomInset + 12,
          paddingHorizontal: isExtended ? 20 : 0,
        },
      ]}>
      <AnimatedIcon name={icon} size={26} color={colors.onPrimary} motion="pop" />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 20,
    width: 58,
    height: 58,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
  },
});
