import * as SecureStore from 'expo-secure-store';

const tokenKey = 'rentflow.access-token';

export function readToken() {
  return SecureStore.getItemAsync(tokenKey);
}

export function writeToken(token: string) {
  return SecureStore.setItemAsync(tokenKey, token, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export function clearToken() {
  return SecureStore.deleteItemAsync(tokenKey);
}
