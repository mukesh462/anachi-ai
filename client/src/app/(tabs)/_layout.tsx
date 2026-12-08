import { Redirect, Tabs, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FloatingBottomDock } from '@/components/home/FloatingBottomDock';
import { useAuthSession } from '@/context/AuthSessionContext';

export default function CustomerTabsLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session, isReady, loadError } = useAuthSession();

  if (!isReady || loadError) return <Redirect href="/" />;
  if (!session) return <Redirect href="/welcome" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
        },
      }}
      tabBar={({ state, navigation }) => {
        const activeTab = state.routes[state.index]?.name;
        return (
          <View
            pointerEvents="box-none"
            style={[StyleSheet.absoluteFill, { bottom: insets.bottom }]}>
            <FloatingBottomDock
              lang={session.lang}
              activeTab={
                activeTab === 'categories' ||
                activeTab === 'orders' ||
                activeTab === 'profile'
                  ? activeTab
                  : 'home'
              }
              onPressHome={() => navigation.navigate('home')}
              onPressCategories={() => navigation.navigate('categories')}
              onPressAnachiAi={() => router.push('/live')}
              onPressOrders={() => navigation.navigate('orders')}
              onPressProfile={() => navigation.navigate('profile')}
            />
          </View>
        );
      }}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="categories" />
      <Tabs.Screen name="orders" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
