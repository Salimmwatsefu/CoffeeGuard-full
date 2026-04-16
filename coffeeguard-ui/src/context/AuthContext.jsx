import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../lib/api';

const AuthContext = createContext(null);

// Utility to decode JWT securely in the browser without external libraries
const decodeJWT = (token) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(jsonPayload);
  } catch (e) {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('coffeeguard_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return !!localStorage.getItem('coffeeguard_token');
  });
  
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const validateSession = async () => {
      const token = localStorage.getItem('coffeeguard_token');
      if (token) {
        try {
          await api.get('/auth/me');
          setIsAuthenticated(true);
        } catch (error) {
          setIsAuthenticated(false);
          setUser(null);
        }
      } else {
        setIsAuthenticated(false);
      }
      setIsLoading(false);
    };
    validateSession();
  }, []);

  const login = async (email, otp) => {
    setIsLoading(true);
    try {
      const response = await api.post('/auth/verify-otp', { email, otp });
      const { access_token } = response.data;
      
      localStorage.setItem('coffeeguard_token', access_token);
      
      // Decode the token to check if backend flagged them as an admin
      const decoded = decodeJWT(access_token);
      const isAdmin = decoded?.is_admin || false;
      
      const userInfo = { email, isAdmin };
      localStorage.setItem('coffeeguard_user', JSON.stringify(userInfo));
      
      setUser(userInfo);
      setIsAuthenticated(true);
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.detail || 'Invalid OTP. Please try again.' 
      };
    } finally {
      setIsLoading(false);
    }
  };

  const requestOtp = async (email) => {
    setIsLoading(true);
    try {
      const response = await api.post('/auth/request-otp', { email });
      return { success: true, message: response.data.message };
    } catch (error) {
      return { 
        success: false, 
        message: error.response?.data?.detail || 'Failed to request OTP.' 
      };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('coffeeguard_token');
    localStorage.removeItem('coffeeguard_user');
    setUser(null);
    setIsAuthenticated(false);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, isLoading, login, logout, requestOtp }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);