import { Platform } from 'react-native';
import { legalPageUrl } from '@/lib/legal-url';

export function webBaseUrl() {
  const value = process.env.EXPO_PUBLIC_WEB_URL;
  if (!value) {
    throw new Error('EXPO_PUBLIC_WEB_URL is missing');
  }
  if (Platform.OS === 'ios' && value.includes('10.0.2.2')) {
    return value.replace('10.0.2.2', 'localhost');
  }
  return value.replace(/\/$/, '');
}

export function legalWebUrl(page: 'terms' | 'privacy', lang: 'es' | 'en') {
  return legalPageUrl(webBaseUrl(), page, lang);
}
