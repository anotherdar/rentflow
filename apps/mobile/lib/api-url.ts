import { Platform } from 'react-native';

export function apiBaseUrl() {
  const value = process.env.EXPO_PUBLIC_API_URL;
  if (!value) {
    throw new Error('EXPO_PUBLIC_API_URL is missing');
  }
  const resolved =
    Platform.OS === 'ios' && value.includes('10.0.2.2')
      ? value.replace('10.0.2.2', 'localhost')
      : value;
  if (!__DEV__ && !resolved.startsWith('https://')) {
    throw new Error('EXPO_PUBLIC_API_URL must use https');
  }
  return resolved;
}
