import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export type IconMotion = 'none' | 'pop' | 'breathe' | 'float' | 'spin' | 'lift';

type Props = {
  name: IconName;
  size?: number;
  color?: string;
  motion?: IconMotion;
  active?: boolean;
  delay?: number;
  style?: StyleProp<ViewStyle>;
};

export function AnimatedIcon({ name, size = 22, color, motion = 'none', active = false, delay = 0, style }: Props) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(motion === 'pop' ? 0.4 : 1);
  const translateY = useSharedValue(0);
  const rotate = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      if (motion === 'pop') scale.set(1);
      return;
    }
    if (motion === 'pop') {
      scale.set(0.4);
      const timer = setTimeout(() => {
        scale.set(withSpring(1, { damping: 11, stiffness: 170, mass: 0.6 }));
      }, delay);
      return () => clearTimeout(timer);
    }
    if (motion === 'breathe') {
      scale.set(
        withRepeat(
          withSequence(
            withTiming(1.09, { duration: 1500, easing: Easing.inOut(Easing.ease) }),
            withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          false
        )
      );
    } else if (motion === 'float') {
      translateY.set(
        withRepeat(
          withSequence(
            withTiming(-5, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
            withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          false
        )
      );
    } else if (motion === 'spin') {
      rotate.set(withRepeat(withTiming(360, { duration: 9000, easing: Easing.linear }), -1, false));
    }
  }, [motion, delay, reduceMotion, scale, translateY, rotate]);

  useEffect(() => {
    if (reduceMotion) return;
    if (motion === 'lift') {
      translateY.set(withSpring(active ? -3 : 0, { damping: 14, stiffness: 240 }));
    }
  }, [active, motion, reduceMotion, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }, { rotate: `${rotate.get()}deg` }, { scale: scale.get() }],
  }));

  return (
    <Animated.View style={[animatedStyle, style]}>
      <Ionicons name={name} size={size} color={color} />
    </Animated.View>
  );
}
