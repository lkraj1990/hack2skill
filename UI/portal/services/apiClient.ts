import { clearSession, setSessionTokens } from '../store/authSlice';
import { store } from '../store/rfpStore';

export async function authorizedFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const state = store.getState();
  const token = state.auth.accessToken;
  const headers = new Headers(init.headers);

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }

  let response = await fetch(input, { ...init, headers });

  if (response.status === 401 && state.auth.refreshToken) {
    const refreshRes = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: state.auth.refreshToken }),
    });

    if (refreshRes.ok) {
      const refreshed = await refreshRes.json();
      store.dispatch(setSessionTokens(refreshed));
      headers.set('Authorization', `Bearer ${refreshed.accessToken}`);
      response = await fetch(input, { ...init, headers });
    } else {
      store.dispatch(clearSession());
    }
  }

  return response;
}
