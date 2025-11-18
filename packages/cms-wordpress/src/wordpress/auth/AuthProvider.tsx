import React, { useEffect, ReactNode } from 'react';
import { initializeAuth } from '@agentic-ai-cms/cms-core';

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  useEffect(() => {
    initializeAuth().catch((error) => {
      console.error('Failed to initialize auth:', error);
    });
  }, []);

  return <>{children}</>;
};
