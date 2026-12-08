import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);
const STORAGE_KEY = 'medislot_auth';
const LOGGED_OUT = { user: null, token: null };

function readSavedAuth() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || LOGGED_OUT;
  } catch {
    return LOGGED_OUT;
  }
}

export function AuthProvider({ children }) {
  // Saved in localStorage so a page refresh does not log the user out
  const [auth, setAuth] = useState(readSavedAuth);

  const login = useCallback((user, token) => {
    const next = { user, token };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setAuth(next);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAuth(LOGGED_OUT);
  }, []);

  const value = useMemo(() => ({
    user: auth.user,
    token: auth.token,
    role: auth.user?.role ?? null,
    login,
    logout,
  }), [auth, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
