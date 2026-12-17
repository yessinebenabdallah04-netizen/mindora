import { Tabs } from 'expo-router';
import { StyleSheet } from 'react-native';

import { Icon, type IconName } from '@/components/ui';
import { colors, typography } from '@/theme';

type TabConfig = {
  name: string;
  title: string;
  icon: IconName;
  activeIcon: IconName;
};

const ACTIVE_TINT = colors.purple600;
const INACTIVE_TINT = colors.textMuted;

const TABS: readonly TabConfig[] = [
  { name: 'home', title: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { name: 'tests', title: 'Tests', icon: 'clipboard-outline', activeIcon: 'clipboard' },
  { name: 'progress', title: 'Progress', icon: 'stats-chart-outline', activeIcon: 'stats-chart' },
  { name: 'assistant', title: 'Assistant', icon: 'sparkles-outline', activeIcon: 'sparkles' },
  { name: 'profile', title: 'Profile', icon: 'person-outline', activeIcon: 'person' },
];

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: ACTIVE_TINT,
        tabBarInactiveTintColor: INACTIVE_TINT,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.label,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ focused, size }) => (
              <Icon
                name={focused ? tab.activeIcon : tab.icon}
                color={focused ? ACTIVE_TINT : INACTIVE_TINT}
                size={size - 2}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  label: { fontSize: typography.caption.fontSize - 2, fontWeight: '600' },
});
