import { Platform } from 'react-native';
import { legalPageUrl } from '@/lib/legal-url';

export function webBaseUrl() {
  const value = process.env.EXPO_PUBLIC_WEB_URL;
  if (!value) {
    throw new Error('EXPO_PUBLIC_WEB_URL is missing');
  }
  const resolved = (
    Platform.OS === 'ios' && value.includes('10.0.2.2')
      ? value.replace('10.0.2.2', 'localhost')
      : value
  ).replace(/\/$/, '');
  if (!__DEV__ && !resolved.startsWith('https://')) {
    throw new Error('EXPO_PUBLIC_WEB_URL must use https');
  }
  return resolved;
}

export function legalWebUrl(page: 'terms' | 'privacy', lang: 'es' | 'en') {
  return legalPageUrl(webBaseUrl(), page, lang);
}
