import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useAppTheme } from '@/theme';

type OrbProps = {
  color: string;
  size: number;
  left: number;
  top: number;
  driftX: number;
  driftY: number;
  duration: number;
  delay: number;
};

function Orb({ color, size, left, top, driftX, driftY, duration, delay }: OrbProps) {
  const reduceMotion = useReducedMotion();
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) return;
    translateX.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(driftX, { duration, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      )
    );
    translateY.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(driftY, { duration: duration * 1.15, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: duration * 1.15, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        false
      )
    );
    scale.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1.08, { duration: duration * 1.3, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: duration * 1.3, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      )
    );
  }, [reduceMotion, delay, driftX, driftY, duration, translateX, translateY, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }, { scale: scale.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.orb,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          left,
          top,
          backgroundColor: color,
        },
        animatedStyle,
      ]}
    />
  );
}

/**
 * One lightweight animated layer: soft gradient + three slow moving orbs.
 * Rendered once at the root. Screens stay transparent so the light shows through.
 */
export function AppBackground() {
  const { colors } = useAppTheme();
  const { width, height } = useWindowDimensions();

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={[colors.backgroundGradient[0], colors.backgroundGradient[1], colors.backgroundGradient[2]]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Orb
        color={colors.orb1}
        size={Math.max(260, width * 0.72)}
        left={-width * 0.28}
        top={-height * 0.04}
        driftX={70}
        driftY={56}
        duration={15000}
        delay={0}
      />
      <Orb
        color={colors.orb2}
        size={Math.max(230, width * 0.62)}
        left={width * 0.42}
        top={height * 0.28}
        driftX={-60}
        driftY={72}
        duration={18000}
        delay={600}
      />
      <Orb
        color={colors.orb3}
        size={Math.max(200, width * 0.52)}
        left={-width * 0.08}
        top={height * 0.62}
        driftX={80}
        driftY={-50}
        duration={16000}
        delay={1200}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  orb: {
    position: 'absolute',
  },
});
