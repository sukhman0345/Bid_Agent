import React, { createContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/authService';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setUser(null);
  }, []);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('access_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const userData = await authService.getCurrentUser();
      if (userData && userData.is_active) {
        setUser(userData);
      } else {
        // User deactivated
        logout();
      }
    } catch (err) {
      console.error('Error loading user profile:', err);
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const data = await authService.login(email, password);
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);
      
      const userData = await authService.getCurrentUser();
      if (userData && !userData.is_active) {
        logout();
        throw new Error('Your account is deactivated. Please contact the administrator.');
      }
      setUser(userData);
      return userData;
    } catch (err) {
      setUser(null);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signup = async (username, email, password, confirmPassword, role, adminRegistrationCode = null) => {
    return await authService.register(username, email, password, confirmPassword, role, adminRegistrationCode);
  };

  useEffect(() => {
    loadUser();

    const handleGlobalLogout = () => {
      logout();
    };
    window.addEventListener('auth-logout', handleGlobalLogout);
    return () => {
      window.removeEventListener('auth-logout', handleGlobalLogout);
    };
  }, [loadUser, logout]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        login,
        signup,
        logout,
        refreshProfile: loadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
