import { createContext, useContext, useState } from 'react';
import { getCurrentUser, getToken, login as doLogin, logout as doLogout } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getCurrentUser());

  const login = async (email, password) => {
    const data = await doLogin(email, password);
    setUser(data.user);
    return data;
  };

  const logout = () => {
    doLogout();
    setUser(null);
  };

  const isAdmin = user?.role === 'admin';
  const isStudent = user?.role === 'student';

  const value = {
    user,
    isAuthenticated: !!getToken(),
    isAdmin,
    isStudent,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
