import { BlurView } from 'expo-blur';
import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedIcon, type IconName } from '@/components/ui/AnimatedIcon';
import { AppText } from '@/components/ui/AppText';
import { PressableScale } from '@/components/ui/PressableScale';
import { Radius, Spacing, useAppTheme } from '@/theme';

type TabMeta = { label: string; icon: IconName; activeIcon: IconName; gold?: boolean };

const TAB_META: Record<string, TabMeta> = {
  index: { label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  library: { label: 'Library', icon: 'folder-open-outline', activeIcon: 'folder-open' },
  planner: { label: 'Planner', icon: 'calendar-outline', activeIcon: 'calendar' },
  tools: { label: 'Tools', icon: 'sparkles-outline', activeIcon: 'sparkles', gold: true },
  profile: { label: 'Profile', icon: 'person-outline', activeIcon: 'person' },
};

export type StudyTabBarState = {
  index: number;
  routes: { key: string; name: string; params?: object }[];
};

export type StudyTabBarNavigation = {
  emit: (event: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean };
  navigate: (name: string, params?: object) => void;
};

export type StudyTabBarProps = {
  state: StudyTabBarState;
  navigation: StudyTabBarNavigation;
};

function TabItem({
  meta,
  focused,
  onPress,
}: {
  meta: TabMeta;
  focused: boolean;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const translateY = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      scale.set(focused ? 1.06 : 1);
      translateY.set(focused ? -2 : 0);
      return;
    }
    if (focused) {
      scale.set(
        withSequence(
          withTiming(1.2, { duration: 130 }),
          withSpring(1.06, { damping: 10, stiffness: 260, mass: 0.6 })
        )
      );
      translateY.set(withSpring(-2, { damping: 14, stiffness: 260 }));
    } else {
      scale.set(withSpring(1, { damping: 14, stiffness: 260 }));
      translateY.set(withSpring(0, { damping: 14, stiffness: 260 }));
    }
  }, [focused, reduceMotion, scale, translateY]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }, { scale: scale.get() }],
  }));

  const activeColor = meta.gold ? colors.goldStrong : colors.primary;

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={meta.label}
      scaleTo={0.88}
      tilt={-1.5}
      style={styles.item}>
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: focused ? (meta.gold ? colors.goldSoft : colors.primarySoft) : 'transparent' },
        ]}>
        <Animated.View style={iconStyle}>
          <AnimatedIcon
            name={focused ? meta.activeIcon : meta.icon}
            size={21}
            color={focused ? activeColor : colors.textMuted}
          />
        </Animated.View>
      </View>
      <AppText variant="caption" color={focused ? activeColor : colors.textMuted} weight={focused ? '700' : '500'}>
        {meta.label}
      </AppText>
    </PressableScale>
  );
}

export function StudyTabBar({ state, navigation }: StudyTabBarProps) {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, 10) }]} pointerEvents="box-none">
      <View style={[styles.bar, { borderColor: colors.border, backgroundColor: colors.tabBar }]}>
        {Platform.OS !== 'web' ? (
          <BlurView
            intensity={isDark ? 50 : 60}
            tint={isDark ? 'dark' : 'light'}
            blurMethod={Platform.OS === 'android' ? 'dimezisBlurViewSdk31Plus' : undefined}
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <View style={styles.row}>
          {state.routes.map((route, index) => {
            const meta = TAB_META[route.name] ?? {
              label: route.name,
              icon: 'ellipse-outline' as IconName,
              activeIcon: 'ellipse' as IconName,
            };
            const focused = state.index === index;
            return (
              <TabItem
                key={route.key}
                meta={meta}
                focused={focused}
                onPress={() => {
                  const event = navigation.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!focused && !event.defaultPrevented) {
                    navigation.navigate(route.name, route.params);
                  }
                }}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    zIndex: 50,
  },
  bar: {
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 4,
  },
  iconWrap: {
    width: 44,
    height: 32,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
