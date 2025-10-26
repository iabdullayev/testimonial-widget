// Authentication context using Clerk
'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useClerk, useUser } from '@clerk/nextjs';
import type { User } from '../types';

type AuthContextType = {
  isLoading: boolean;
  isSignedIn: boolean;
  user: User | null;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  isLoading: true,
  isSignedIn: false,
  user: null,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const clerk = useClerk();
  const { isSignedIn, user: clerkUser } = useUser();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    if (clerk.loaded && isSignedIn && clerkUser) {
      // Fetch additional user data from your API if needed
      fetch('/api/auth/user')
        .then((res) => res.json())
        .then((data) => setUser(data))
        .catch(console.error);
    }
  }, [clerk.loaded, isSignedIn, clerkUser]);

  return (
    <AuthContext.Provider
      value={{
        isLoading: !clerk.loaded,
        isSignedIn: !!isSignedIn,
        user,
        signOut: () => clerk.signOut(),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}