import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'RentFlow',
  slug: 'rentflow',
  scheme: 'rentflow',
  version: '0.0.0',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  plugins: ['expo-router'],
  ios: {
    bundleIdentifier: 'com.rentflow.mobile',
  },
  android: {
    package: 'com.rentflow.mobile',
  },
});
