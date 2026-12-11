import { Platform } from 'react-native';

export function apiBaseUrl() {
  const value = process.env.EXPO_PUBLIC_API_URL;
  if (!value) {
    throw new Error('EXPO_PUBLIC_API_URL is missing');
  }
  if (Platform.OS === 'ios' && value.includes('10.0.2.2')) {
    return value.replace('10.0.2.2', 'localhost');
  }
  return value;
}
