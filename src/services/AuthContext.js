import { createContext, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from './queries';
import { authAPI } from './api';

const AuthContext = createContext({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  login: () => {},
  logout: () => {},
});

export const AuthProvider = ({ children }) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const { data: userData, isLoading, error } = useCurrentUser();

  useEffect(() => {
    if (!isLoading) {
      setIsInitialized(true);
    }
  }, [isLoading]);

  // Handle authentication errors by clearing invalid tokens
  useEffect(() => {
    if (error?.response?.status === 401) {
      localStorage.removeItem('auth_token');
    }
  }, [error]);

  const user = userData?.success ? userData.data : null;
  const isAuthenticated = !!user && !error && !!localStorage.getItem('auth_token');

  const login = (userData) => {
    // The actual login is handled by the mutation
    // This is just for context updates
  };

  const queryClient = useQueryClient();

  const logout = async () => {
    try {
      // First remove auth token to prevent any new requests
      localStorage.removeItem('auth_token');
      
      // Specifically remove user query data to force immediate state change
      queryClient.setQueryData(['user'], null);
      
      // Cancel all queries immediately
      await queryClient.cancelQueries();
      
      // Clear all cached data
      queryClient.clear();
      
      // Call the API logout to clear server-side state
      await authAPI.logout();
      
    } catch (error) {
      console.error('Logout error:', error);
      // Even if logout fails, ensure local cleanup
      localStorage.removeItem('auth_token');
      queryClient.setQueryData(['user'], null);
      await queryClient.cancelQueries();
      queryClient.clear();
    } finally {
      // Always force navigation to landing page
      window.location.href = '/';
    }
  };

  const value = {
    user,
    isLoading: !isInitialized,
    isAuthenticated,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;