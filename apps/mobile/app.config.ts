import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'RentFlow',
  slug: 'rentflow',
  scheme: 'rentflow',
  version: '0.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'dark',
  icon: './assets/images/icon.png',
  web: {
    bundler: 'metro',
  },
  plugins: [
    'expo-router',
    'expo-font',
    'expo-secure-store',
    'expo-sharing',
    [
      'expo-image-picker',
      {
        photosPermission:
          'RentFlow needs photo access to attach your driver license.',
        cameraPermission:
          'RentFlow needs camera access to capture your driver license.',
      },
    ],
    [
      'expo-splash-screen',
      {
        backgroundColor: '#121212',
        image: './assets/images/splash-icon-dark.png',
        dark: {
          image: './assets/images/splash-icon-dark.png',
          backgroundColor: '#121212',
        },
        imageWidth: 200,
      },
    ],
  ],
  ios: {
    bundleIdentifier: 'com.rentflow.mobile',
    icon: {
      light: './assets/images/icon.png',
      dark: './assets/images/icon-dark.png',
      tinted: './assets/images/icon-tinted.png',
    },
  },
  android: {
    package: 'com.rentflow.mobile',
    icon: './assets/images/icon.png',
    adaptiveIcon: {
      foregroundImage: './assets/images/android-foreground.png',
      backgroundColor: '#121212',
      monochromeImage: './assets/images/android-monochrome.png',
    },
  },
});
