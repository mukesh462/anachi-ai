import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthSessionProvider } from '@/context/AuthSessionContext';
import { LocationProvider } from '@/context/LocationContext';
import { StoreProvider } from '@/context/StoreContext';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider value={DefaultTheme}>
        <AuthSessionProvider>
          <LocationProvider>
            <StoreProvider>
              <StatusBar style="light" />
              <Stack screenOptions={{ headerShown: false }} />
            </StoreProvider>
          </LocationProvider>
        </AuthSessionProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
