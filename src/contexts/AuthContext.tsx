'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { config } from '@/lib/config';

interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  created_at: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Default user from env-backed config (for dev)
const ADMIN_USER: User = {
  id: 'admin-user-id',
  email: config.defaultUser.email,
  first_name: 'Admin',
  last_name: 'User',
  created_at: new Date().toISOString(),
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(ADMIN_USER);
  const [loading, setLoading] = useState(false);

  const refreshUser = async () => {
    console.log('🔄 Refreshing user...');
    // Always return the hardcoded admin user
    setUser(ADMIN_USER);
  };

  const signOut = async () => {
    console.log('🚪 Sign out called - but authentication is disabled');
    // Don't actually sign out, just keep the admin user
    setUser(ADMIN_USER);
  };

  useEffect(() => {
    console.log('🚀 AuthProvider initializing with hardcoded admin user...');
    // Immediately set the admin user and mark as not loading
    setUser(ADMIN_USER);
    setLoading(false);
  }, []);

  const value = {
    user,
    loading,
    signOut,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};