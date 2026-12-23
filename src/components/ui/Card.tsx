import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Radius, Shadows, Spacing, useAppTheme } from '@/theme';

type Props = {
  children: ReactNode;
  tone?: 'default' | 'primary' | 'gold';
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Card({ children, tone = 'default', padded = true, style }: Props) {
  const { colors } = useAppTheme();
  const backgroundColor =
    tone === 'gold' ? colors.goldSoft : tone === 'primary' ? colors.primarySoft : colors.surface;
  const borderColor = tone === 'gold' ? colors.goldStrong + '55' : tone === 'primary' ? colors.primary + '33' : colors.border;

  return (
    <View
      style={[
        styles.card,
        Shadows.card,
        { backgroundColor, borderColor },
        padded && styles.padded,
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  padded: {
    padding: Spacing.lg,
  },
});
