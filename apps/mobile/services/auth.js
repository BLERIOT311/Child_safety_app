// Keeps track of who is logged in. The login token is saved in the phone's
// secure storage (encrypted), so the parent stays logged in.
import * as SecureStore from 'expo-secure-store';
import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as api from './api';
import { forgetPushToken } from './notifications';

const TOKEN_KEY = 'safetag.token';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const saveSession = useCallback(async ({ token: newToken, user: newUser }) => {
    api.setAuthToken(newToken);
    await SecureStore.setItemAsync(TOKEN_KEY, newToken);
    setUser(newUser);
    setToken(newToken);
  }, []);

  const signOut = useCallback(async () => {
    await forgetPushToken().catch(() => {}); // stop alerts on this phone
    api.setAuthToken(null);
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
    setUser(null);
    setToken(null);
  }, []);

  // On app start: load the saved token and check it still works.
  useEffect(() => {
    api.setOnUnauthorized(() => signOut());
    (async () => {
      try {
        const saved = await SecureStore.getItemAsync(TOKEN_KEY);
        if (saved) {
          api.setAuthToken(saved);
          const me = await api.getMe();
          setUser(me);
          setToken(saved);
        }
      } catch (err) {
        // 401 is handled by signOut. If the server is just unreachable,
        // keep the saved login and let the screens show the error.
        const saved = await SecureStore.getItemAsync(TOKEN_KEY).catch(() => null);
        if (saved && err.status !== 401) setToken(saved);
      } finally {
        setLoading(false);
      }
    })();
  }, [signOut]);

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      signIn: async (email, password) => saveSession(await api.login(email, password)),
      signUp: async (email, password) => saveSession(await api.register(email, password)),
      signOut,
    }),
    [token, user, loading, saveSession, signOut]
  );

  return createElement(AuthContext.Provider, { value }, children);
}

export function useAuth() {
  return useContext(AuthContext);
}
