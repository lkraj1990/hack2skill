import * as SecureStore from 'expo-secure-store';

export async function mobileAuthorizedFetch(url: string, init: RequestInit = {}) {
  const token = await SecureStore.getItemAsync('tenderforge_access_token');
  const headers = new Headers(init.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(url, { ...init, headers });
}
