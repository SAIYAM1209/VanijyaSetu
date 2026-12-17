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
    // Check if user is logged in
    const storedUser = localStorage.getItem('vanijyasetuUser') || localStorage.getItem('invoicifyUser');
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const login = (userData) => {
    setUser(userData);
    localStorage.setItem('vanijyasetuUser', JSON.stringify(userData));
    localStorage.setItem('invoicifyUser', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('vanijyasetuUser');
    localStorage.removeItem('invoicifyUser');
  };

  const updateUser = (updatedFields) => {
    setUser(prev => {
      const updated = { ...prev, ...updatedFields };
      localStorage.setItem('vanijyasetuUser', JSON.stringify(updated));
      localStorage.setItem('invoicifyUser', JSON.stringify(updated));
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