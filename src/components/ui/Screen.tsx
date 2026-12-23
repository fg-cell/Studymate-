import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomInset, MaxContentWidth, Spacing } from '@/theme';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  tabInset?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
};

/** Transparent screen wrapper. The animated background shows through. */
export function Screen({
  children,
  scroll = true,
  padded = true,
  tabInset = true,
  contentStyle,
  edges = ['top', 'left', 'right'],
}: Props) {
  const bottomPadding = tabInset ? BottomInset + Spacing.xxl : Spacing.xxl;

  if (!scroll) {
    return (
      <SafeAreaView edges={edges} style={styles.flex}>
        <View style={[styles.screen, padded && styles.padded, contentStyle]}>{children}</View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={edges} style={styles.flex}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPadding }, contentStyle]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={[styles.inner, padded && styles.padded]}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  padded: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
  },
});
