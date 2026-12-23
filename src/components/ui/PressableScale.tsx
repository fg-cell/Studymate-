import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const SPRING = { damping: 16, stiffness: 320, mass: 0.6 };

type Props = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  scaleTo?: number;
  tilt?: number;
  liftTo?: number;
};

/**
 * Pressable with springy squash and tilt feedback.
 * Uses Animated.createAnimatedComponent(Pressable) because Pressable cannot
 * take an Animated.Value in a style transform directly.
 */
export function PressableScale({
  style,
  children,
  scaleTo = 0.96,
  tilt = 0,
  liftTo = 0,
  disabled,
  onPressIn,
  onPressOut,
  ...rest
}: Props) {
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);
  const lift = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.get() }, { rotate: `${rotate.get()}deg` }, { scale: scale.get() }],
  }));

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        if (!disabled) {
          scale.set(withSpring(scaleTo, SPRING));
          rotate.set(withSpring(tilt, SPRING));
          lift.set(withSpring(liftTo, SPRING));
        }
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        scale.set(withSpring(1, SPRING));
        rotate.set(withSpring(0, SPRING));
        lift.set(withSpring(0, SPRING));
        onPressOut?.(event);
      }}
      style={[style, animatedStyle]}>
      {children}
    </AnimatedPressable>
  );
}
