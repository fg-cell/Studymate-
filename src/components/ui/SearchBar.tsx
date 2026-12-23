import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { Radius, Spacing, useAppTheme } from '@/theme';

import { AnimatedIcon } from './AnimatedIcon';
import { PressableScale } from './PressableScale';

type Props = {
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
};

const SPRING = { damping: 18, stiffness: 260 };

export function SearchBar({ value, onChangeText, placeholder = 'Search' }: Props) {
  const { colors } = useAppTheme();
  const [focused, setFocused] = useState(false);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Animated.View
      style={[
        styles.wrapper,
        animatedStyle,
        {
          backgroundColor: colors.input,
          borderColor: focused ? colors.primary : colors.border,
        },
      ]}>
      <AnimatedIcon name="search-outline" size={18} color={focused ? colors.primary : colors.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        style={[styles.input, { color: colors.text }]}
        onFocus={() => {
          setFocused(true);
          scale.set(withSpring(1.015, SPRING));
        }}
        onBlur={() => {
          setFocused(false);
          scale.set(withSpring(1, SPRING));
        }}
        returnKeyType="search"
        accessibilityLabel={placeholder}
      />
      {value.length > 0 ? (
        <PressableScale
          onPress={() => onChangeText('')}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          scaleTo={0.85}
          style={styles.clear}>
          <AnimatedIcon name="close-circle" size={18} color={colors.textMuted} />
        </PressableScale>
      ) : (
        <View style={styles.clear} />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.md,
    minHeight: 48,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: Spacing.sm,
  },
  clear: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
