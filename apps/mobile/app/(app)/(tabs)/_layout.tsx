import { Tabs } from 'expo-router';
import { AppTabBar } from '@/components/app-tab-bar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => (
        <AppTabBar state={props.state} navigateToTab={props.navigateToTab} />
      )}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="agencies" />
      <Tabs.Screen name="contracts" />
      <Tabs.Screen name="profile" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
