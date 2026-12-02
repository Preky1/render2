import { createContext, useContext, useState } from 'react';
import { getCurrentUser, getToken, login as doLogin, logout } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getCurrentUser());

  const login = async (email, password) => {
    const data = await doLogin(email, password);
    setUser(data.user);
    return data;
  };

  const value = {
    user,
    isAuthenticated: !!getToken(),
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
