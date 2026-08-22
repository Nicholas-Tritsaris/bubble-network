import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '@shared/types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (user: User, token: string) => void;
  logout: () => void;
  setUser: (user: User) => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUserState] = useState<User | null>(() => {
    const saved = localStorage.getItem('bubble_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [token, setTokenState] = useState<string | null>(() => {
    return localStorage.getItem('bubble_token');
  });

  const login = (userData: User, jwtToken: string) => {
    setUserState(userData);
    setTokenState(jwtToken);
    localStorage.setItem('bubble_user', JSON.stringify(userData));
    localStorage.setItem('bubble_token', jwtToken);
  };

  const logout = () => {
    setUserState(null);
    setTokenState(null);
    localStorage.removeItem('bubble_user');
    localStorage.removeItem('bubble_token');
  };

  const setUser = (userData: User) => {
    setUserState(userData);
    localStorage.setItem('bubble_user', JSON.stringify(userData));
  };

  const isAdmin = Boolean(user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || user.role === 'OPERATOR'));

  return (
    <AuthContext.Provider value={{ user, token, login, logout, setUser, isAuthenticated: Boolean(token), isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
