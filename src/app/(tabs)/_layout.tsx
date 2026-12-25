import { Tabs } from 'expo-router';

import { StudyTabBar, type StudyTabBarProps } from '@/components/StudyTabBar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => {
        const tabProps = props as unknown as StudyTabBarProps;
        return (
          <StudyTabBar
            state={tabProps.state}
            emitter={tabProps.emitter}
            navigateToTab={tabProps.navigateToTab}
          />
        );
      }}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: 'transparent' },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="library" options={{ title: 'Library' }} />
      <Tabs.Screen name="planner" options={{ title: 'Planner' }} />
      <Tabs.Screen name="tools" options={{ title: 'Tools' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
