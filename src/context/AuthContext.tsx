import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  getUserProfile,
  saveUserProfile,
} from '../services/firestoreService';
import { MasterProfile } from '../types';

let cachedAccessToken: string | null = null;

interface AuthContextType {
  user: User | null;
  loading: boolean;
  authError: string | null;
  accessToken: string | null;
  signInWithGoogle: () => Promise<string | null>;
  ensureDriveToken: () => Promise<string | null>;
  logout: () => Promise<void>;
  saveCurrentProfile: (profile: MasterProfile) => Promise<boolean>;
  isSaving: boolean;
  lastSavedAt: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{
  children: React.ReactNode;
  onCloudProfileLoaded?: (profile: MasterProfile) => void;
  currentLocalProfile?: MasterProfile;
}> = ({ children, onCloudProfileLoaded, currentLocalProfile }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(cachedAccessToken);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setLoading(false);

      if (!currentUser) {
        cachedAccessToken = null;
        setAccessToken(null);
      } else {
        try {
          // Check if user has an existing cloud profile
          const cloudProfile = await getUserProfile(currentUser.uid);
          if (cloudProfile && onCloudProfileLoaded) {
            onCloudProfileLoaded(cloudProfile);
          } else if (!cloudProfile && currentLocalProfile) {
            // First time sign-up: seed cloud with current master profile
            await saveUserProfile(currentUser.uid, currentLocalProfile, {
              email: currentUser.email,
              displayName: currentUser.displayName,
              photoURL: currentUser.photoURL,
            });
            setLastSavedAt(new Date().toLocaleTimeString());
          }
        } catch (err) {
          console.error('Error handling auth state profile sync:', err);
        }
      }
    });

    return () => unsubscribe();
  }, [onCloudProfileLoaded, currentLocalProfile]);

  const signInWithGoogle = async (): Promise<string | null> => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      const token = credential?.accessToken || null;
      if (token) {
        cachedAccessToken = token;
        setAccessToken(token);
      }

      if (result.user && currentLocalProfile) {
        const cloudProfile = await getUserProfile(result.user.uid);
        if (!cloudProfile) {
          await saveUserProfile(result.user.uid, currentLocalProfile, {
            email: result.user.email,
            displayName: result.user.displayName,
            photoURL: result.user.photoURL,
          });
        }
      }
      return token;
    } catch (error: any) {
      console.error('Google Sign-in Error:', error);
      if (error.code === 'auth/popup-blocked') {
        setAuthError('Sign-in popup was blocked by your browser. Please allow popups for this site.');
      } else if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
        // User closed popup without signing in or cancelled, safe to ignore
      } else {
        setAuthError(error.message || 'Failed to sign in with Google.');
      }
      return null;
    }
  };

  const ensureDriveToken = async (): Promise<string | null> => {
    if (cachedAccessToken) return cachedAccessToken;
    return await signInWithGoogle();
  };

  const logout = async () => {
    try {
      await signOut(auth);
      cachedAccessToken = null;
      setAccessToken(null);
    } catch (error: any) {
      console.error('Logout error:', error);
    }
  };

  const saveCurrentProfile = async (profile: MasterProfile): Promise<boolean> => {
    if (!user) return false;
    setIsSaving(true);
    try {
      await saveUserProfile(user.uid, profile, {
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
      });
      setLastSavedAt(new Date().toLocaleTimeString());
      setIsSaving(false);
      return true;
    } catch (err) {
      console.error('Failed to save profile to Firestore:', err);
      setIsSaving(false);
      return false;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        accessToken,
        signInWithGoogle,
        ensureDriveToken,
        logout,
        saveCurrentProfile,
        isSaving,
        lastSavedAt,
      }}
    >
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
