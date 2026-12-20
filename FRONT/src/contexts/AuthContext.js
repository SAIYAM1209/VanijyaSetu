import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Clear legacy persistent session so closing the browser logs out
    localStorage.removeItem('vanijyasetuUser');
    localStorage.removeItem('invoicifyUser');

    // Check if user is logged in for this browser tab/session
    const storedUser = sessionStorage.getItem('vanijyasetuUser') || sessionStorage.getItem('invoicifyUser');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const login = (userData) => {
    setUser(userData);
    sessionStorage.setItem('vanijyasetuUser', JSON.stringify(userData));
    sessionStorage.setItem('invoicifyUser', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem('vanijyasetuUser');
    sessionStorage.removeItem('invoicifyUser');
    localStorage.removeItem('vanijyasetuUser');
    localStorage.removeItem('invoicifyUser');
  };

  const updateUser = (updatedFields) => {
    setUser(prev => {
      const updated = { ...prev, ...updatedFields };
      sessionStorage.setItem('vanijyasetuUser', JSON.stringify(updated));
      sessionStorage.setItem('invoicifyUser', JSON.stringify(updated));
      return updated;
    });
  };

  const hasRole = (role) => {
    return user && user.role === role;
  };

  const hasAnyRole = (...roles) => {
    return user && roles.includes(user.role);
  };

  const value = {
    user,
    login,
    logout,
    updateUser,
    hasRole,
    hasAnyRole,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};