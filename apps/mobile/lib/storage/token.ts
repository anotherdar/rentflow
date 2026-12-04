import * as SecureStore from 'expo-secure-store';

const tokenKey = 'rentflow.access-token';

export function readToken() {
  return SecureStore.getItemAsync(tokenKey);
}

export function clearToken() {
  return SecureStore.deleteItemAsync(tokenKey);
}
