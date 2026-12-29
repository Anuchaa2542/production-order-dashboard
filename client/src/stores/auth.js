import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { ApiRequestError, apiRequest } from '../api/client';

const STORAGE_KEY = 'production-orders.session';

function readSession() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

export const useAuthStore = defineStore('auth', () => {
  const session = ref(readSession());
  const notice = ref('');

  const isSignedIn = computed(() => Boolean(session.value?.token));
  const username = computed(() => session.value?.user.username ?? '');

  async function signIn(credentials) {
    session.value = await apiRequest('/auth/login', { method: 'POST', body: credentials });
    // sessionStorage: survives a reload, gone when the tab closes.
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session.value));
    notice.value = '';
  }

  function signOut(message = '') {
    session.value = null;
    sessionStorage.removeItem(STORAGE_KEY);
    notice.value = message;
  }

  /** Calls the API as the signed-in user, and signs out when the session has expired. */
  async function request(path, options = {}) {
    try {
      return await apiRequest(path, { ...options, token: session.value?.token });
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) signOut(error.message);
      throw error;
    }
  }

  return { notice, isSignedIn, username, signIn, signOut, request };
});
