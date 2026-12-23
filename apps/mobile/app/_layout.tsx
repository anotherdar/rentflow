import '@/lib/i18n';
import 'react-native-gesture-handler';
import 'react-native-reanimated';
import '../global.css';
import { ThemeProvider } from '@react-navigation/native';
import { createQueryClient, RentflowClientProvider } from '@rentflow/client';
import { useFonts } from 'expo-font';
import { Stack, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';
import { Image, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { Geist_400Regular, Geist_500Medium } from '@expo-google-fonts/geist';
import {
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { SpaceMono_400Regular } from '@expo-google-fonts/space-mono';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { PortalHost } from '@rn-primitives/portal';
import { QueryClientProvider } from '@tanstack/react-query';
import { AppToaster } from '@/components/toaster';
import { SessionGate } from '@/features/auth/session-gate';
import { apiBaseUrl } from '@/lib/api-url';
import { routeAccess } from '@/lib/route-access';
import { clearPrivateCache } from '@/lib/private-cache';
import { clearToken, readToken } from '@/lib/storage/token';
import {
  useHasToken,
  useLocale,
  useSessionReady,
  useSessionStore,
} from '@/lib/store/session';
import { i18n } from '@/lib/i18n';
import { NAV_THEME } from '@/lib/theme';
import mark from '../assets/images/splash-icon-dark.png';

SplashScreen.preventAutoHideAsync();

const queryClient = createQueryClient();

export default function RootLayout() {
  const ready = useSessionReady();
  const hasToken = useHasToken();
  const locale = useLocale();
  const [fontsLoaded, fontError] = useFonts({
    'SpaceGrotesk-Bold': SpaceGrotesk_700Bold,
    'SpaceGrotesk-Semi': SpaceGrotesk_600SemiBold,
    Geist: Geist_400Regular,
    'Geist-Medium': Geist_500Medium,
    SpaceMono: SpaceMono_400Regular,
  });

  useEffect(() => {
    void readToken().then((token) => {
      useSessionStore.getState().hydrate(token);
    });
  }, []);

  useEffect(() => {
    void i18n.changeLanguage(locale);
  }, [locale]);

  useEffect(() => {
    if (!fontsLoaded || !ready) return;
    void SplashScreen.hideAsync();
  }, [fontsLoaded, ready]);

  const clientConfig = useMemo(
    () => ({
      baseUrl: apiBaseUrl(),
      getToken: () => useSessionStore.getState().token,
      onUnauthorized: () => {
        void clearToken().then(async () => {
          await clearPrivateCache();
          queryClient.clear();
          useSessionStore.getState().clearSession();
          router.replace('/login');
        });
      },
    }),
    [],
  );

  if (fontError) throw fontError;
  const boot = (
    <View
      onLayout={() => {
        void SplashScreen.hideAsync();
      }}
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#121212',
      }}
    >
      <Image
        accessibilityIgnoresInvertColors
        source={mark}
        style={{ width: 224, height: 224 }}
      />
    </View>
  );
  if (!fontsLoaded || !ready) return boot;

  const access = routeAccess(hasToken);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <QueryClientProvider client={queryClient}>
          <RentflowClientProvider config={clientConfig}>
            <BottomSheetModalProvider>
              <ThemeProvider value={NAV_THEME.dark}>
                <StatusBar style="light" />
                <SessionGate boot={boot}>
                  <Stack
                    screenOptions={{ headerShown: false, animation: 'none' }}
                  >
                    <Stack.Screen name="index" />
                    <Stack.Screen name="privacy" />
                    <Stack.Screen name="terms" />
                    <Stack.Protected
                      guard={access.auth}
                      redirectTo={access.authRedirect}
                    >
                      <Stack.Screen name="(auth)" />
                    </Stack.Protected>
                    <Stack.Protected
                      guard={access.app}
                      redirectTo={access.appRedirect}
                    >
                      <Stack.Screen name="(app)" />
                    </Stack.Protected>
                  </Stack>
                </SessionGate>
                <PortalHost />
                <AppToaster />
              </ThemeProvider>
            </BottomSheetModalProvider>
          </RentflowClientProvider>
        </QueryClientProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
