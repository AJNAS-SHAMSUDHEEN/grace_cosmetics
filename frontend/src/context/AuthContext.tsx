import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, Address, UserRole } from '../types';
import { api } from '../services/api';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile as updateFirebaseProfile,
} from 'firebase/auth';

interface AuthContextType {
  user: UserProfile | null;
  isAdmin: boolean;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  authModalMode: 'login' | 'register' | 'forgot';
  setAuthModalMode: (mode: 'login' | 'register' | 'forgot') => void;
  openLoginModal: () => void;
  openRegisterModal: () => void;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (
    email: string,
    password: string,
    displayName: string,
    phone?: string
  ) => Promise<{ success: boolean; error?: string }>;
  requestOtp: (
    phone: string
  ) => Promise<{ success: boolean; error?: string; cooldownSeconds?: number; devOtpPreview?: string }>;
  verifyOtp: (
    phone: string,
    code: string,
    displayName?: string
  ) => Promise<{ success: boolean; error?: string }>;
  forgotPassword: (
    email: string
  ) => Promise<{ success: boolean; error?: string; devResetPreview?: string }>;
  resetPassword: (
    email: string,
    code: string,
    newPassword: string
  ) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateUserProfile: (data: Partial<UserProfile>) => Promise<{ success: boolean; error?: string }>;
  addAddress: (address: Omit<Address, 'id'>) => Promise<void>;
  updateAddress: (id: string, address: Partial<Omit<Address, 'id'>>) => Promise<void>;
  removeAddress: (id: string) => Promise<void>;
  setDefaultAddress: (id: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_USER_KEY = 'grace_user_session';

const mapApiAddress = (a: any): Address => ({
  id: String(a.id),
  fullName: a.full_name || a.fullName || '',
  phone: a.phone || '',
  streetAddress: a.street_address || a.streetAddress || '',
  apartment: a.apartment || undefined,
  city: a.city || '',
  state: a.state || '',
  postalCode: a.postal_code || a.postalCode || '',
  country: a.country || 'India',
  isDefault: Boolean(a.is_default ?? a.isDefault),
});

const mapApiUser = (u: any): UserProfile => ({
  uid: String(u.uid || u.id),
  email: u.email,
  displayName: u.display_name || u.displayName || u.email?.split('@')[0] || 'Member',
  role: (u.role === 'admin' ? 'admin' : 'customer') as UserRole,
  phone: u.phone || undefined,
  addresses: Array.isArray(u.addresses) ? u.addresses.map(mapApiAddress) : [],
  createdAt: u.created_at || u.createdAt || new Date().toISOString(),
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const token = localStorage.getItem('grace_auth_token');
      if (!token) return null;
      const saved = localStorage.getItem(LOCAL_STORAGE_USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'forgot'>('login');

  useEffect(() => {
    if (user) {
      localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(LOCAL_STORAGE_USER_KEY);
    }
  }, [user]);

  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
    };
    window.addEventListener('grace:auth-expired', handleExpired);
    return () => window.removeEventListener('grace:auth-expired', handleExpired);
  }, []);

  // Restore verified session from FastAPI JWT token (or Firebase if active)
  useEffect(() => {
    const token = localStorage.getItem('grace_auth_token');
    if (token) {
      api.auth
        .getMe()
        .then((remoteUser) => {
          setUser(mapApiUser(remoteUser));
        })
        .catch(() => {
          if (!localStorage.getItem('grace_auth_token')) {
            setUser(null);
          }
        })
        .finally(() => setIsLoading(false));
      return;
    }

    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        if (firebaseUser) {
          const profile: UserProfile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Member',
            role: 'customer',
            addresses: user?.addresses || [],
            createdAt: firebaseUser.metadata.creationTime || new Date().toISOString(),
          };
          setUser(profile);
        }
        setIsLoading(false);
      });
      return () => unsubscribe();
    }

    setIsLoading(false);
  }, []);

  const openLoginModal = () => {
    setAuthModalMode('login');
    setIsAuthModalOpen(true);
  };

  const openRegisterModal = () => {
    setAuthModalMode('register');
    setIsAuthModalOpen(true);
  };

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const res = await api.auth.login(email.trim(), password);
      if (res?.user) {
        setUser(mapApiUser(res.user));
        setIsAuthModalOpen(false);
        return { success: true };
      }
      return { success: false, error: 'Authentication failed.' };
    } catch (err: any) {
      if (isFirebaseConfigured && auth && err instanceof TypeError) {
        try {
          const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
          const loggedProfile: UserProfile = {
            uid: cred.user.uid,
            email: cred.user.email || '',
            displayName: cred.user.displayName || email.split('@')[0],
            role: 'customer',
            addresses: [],
            createdAt: new Date().toISOString(),
          };
          setUser(loggedProfile);
          setIsAuthModalOpen(false);
          return { success: true };
        } catch (fbErr: any) {
          return { success: false, error: fbErr.message || 'Failed to sign in.' };
        }
      }
      return { success: false, error: err?.message || 'Unable to verify credentials. Check server connection.' };
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (
    email: string,
    password: string,
    displayName: string,
    phone?: string
  ): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const res = await api.auth.register({
        email: email.trim(),
        password,
        display_name: displayName.trim() || email.split('@')[0],
        ...(phone?.trim() ? { phone: phone.trim() } : {}),
      });
      if (res?.user) {
        setUser(mapApiUser(res.user));
        setIsAuthModalOpen(false);
        return { success: true };
      }
      return { success: false, error: 'Registration failed.' };
    } catch (err: any) {
      if (isFirebaseConfigured && auth && err instanceof TypeError) {
        try {
          const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
          await updateFirebaseProfile(cred.user, { displayName: displayName.trim() });
          const newProfile: UserProfile = {
            uid: cred.user.uid,
            email: cred.user.email || '',
            displayName: displayName.trim(),
            role: 'customer',
            addresses: [],
            createdAt: new Date().toISOString(),
          };
          setUser(newProfile);
          setIsAuthModalOpen(false);
          return { success: true };
        } catch (fbErr: any) {
          return { success: false, error: fbErr.message || 'Registration failed.' };
        }
      }
      return { success: false, error: err?.message || 'Registration failed.' };
    } finally {
      setIsLoading(false);
    }
  };

  const requestOtp = async (phone: string) => {
    try {
      const res = await api.auth.requestOtp(phone);
      return {
        success: true,
        cooldownSeconds: res.resend_cooldown_seconds || 60,
        devOtpPreview: res.dev_otp_preview,
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Could not send OTP.' };
    }
  };

  const verifyOtp = async (phone: string, code: string, displayName?: string) => {
    setIsLoading(true);
    try {
      const res = await api.auth.verifyOtp(phone, code, displayName);
      if (res?.user) {
        setUser(mapApiUser(res.user));
        setIsAuthModalOpen(false);
        return { success: true };
      }
      return { success: false, error: 'OTP verification failed.' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Invalid or expired OTP.' };
    } finally {
      setIsLoading(false);
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      const res = await api.auth.forgotPassword(email.trim());
      return { success: true, devResetPreview: res.dev_reset_preview };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Unable to process reset request.' };
    }
  };

  const resetPassword = async (email: string, code: string, newPassword: string) => {
    try {
      await api.auth.resetPassword(email.trim(), code.trim(), newPassword);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Password reset failed.' };
    }
  };

  const logout = async (): Promise<void> => {
    await api.auth.logout();
    if (isFirebaseConfigured && auth) {
      try {
        await signOut(auth);
      } catch (e) {
        console.warn('Signout error', e);
      }
    }
    setUser(null);
  };

  const updateUserProfile = async (
    data: Partial<UserProfile>
  ): Promise<{ success: boolean; error?: string }> => {
    if (!user) return { success: false, error: 'Not signed in' };

    const token = localStorage.getItem('grace_auth_token');
    if (token && (data.displayName !== undefined || data.phone !== undefined)) {
      try {
        const res = await api.auth.updateProfile({
          display_name: data.displayName,
          phone: data.phone,
        });
        setUser(mapApiUser(res));
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err?.message || 'Failed to update profile.' };
      }
    }

    setUser({ ...user, ...data });
    return { success: true };
  };

  const addAddress = async (addressData: Omit<Address, 'id'>) => {
    if (!user) return;
    const created = await api.auth.addAddress({
      full_name: addressData.fullName,
      phone: addressData.phone,
      street_address: addressData.streetAddress,
      apartment: addressData.apartment,
      city: addressData.city,
      state: addressData.state,
      postal_code: addressData.postalCode,
      country: addressData.country,
      is_default: user.addresses.length === 0 ? true : Boolean(addressData.isDefault),
    });
    const mapped = mapApiAddress(created);
    let updatedAddresses = [...user.addresses];
    if (mapped.isDefault) {
      updatedAddresses = updatedAddresses.map((a) => ({ ...a, isDefault: false }));
    }
    updatedAddresses.push(mapped);
    setUser({ ...user, addresses: updatedAddresses });
  };

  const updateAddress = async (id: string, addressData: Partial<Omit<Address, 'id'>>) => {
    if (!user) return;
    const payload: any = {};
    if (addressData.fullName !== undefined) payload.full_name = addressData.fullName;
    if (addressData.phone !== undefined) payload.phone = addressData.phone;
    if (addressData.streetAddress !== undefined) payload.street_address = addressData.streetAddress;
    if (addressData.apartment !== undefined) payload.apartment = addressData.apartment;
    if (addressData.city !== undefined) payload.city = addressData.city;
    if (addressData.state !== undefined) payload.state = addressData.state;
    if (addressData.postalCode !== undefined) payload.postal_code = addressData.postalCode;
    if (addressData.country !== undefined) payload.country = addressData.country;
    if (addressData.isDefault !== undefined) payload.is_default = addressData.isDefault;

    const updated = mapApiAddress(await api.auth.updateAddress(id, payload));
    setUser({
      ...user,
      addresses: user.addresses.map((a) => {
        if (a.id === id) return updated;
        return updated.isDefault ? { ...a, isDefault: false } : a;
      }),
    });
  };

  const removeAddress = async (id: string) => {
    if (!user) return;
    await api.auth.deleteAddress(id);
    const filtered = user.addresses.filter((a) => a.id !== id);
    if (filtered.length > 0 && !filtered.some((a) => a.isDefault)) {
      filtered[0].isDefault = true;
    }
    setUser({ ...user, addresses: filtered });
  };

  const setDefaultAddress = async (id: string) => {
    if (!user) return;
    await api.auth.setDefaultAddress(id);
    const updated = user.addresses.map((a) => ({
      ...a,
      isDefault: a.id === id,
    }));
    setUser({ ...user, addresses: updated });
  };

  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdmin,
        isLoading,
        isAuthModalOpen,
        setIsAuthModalOpen,
        authModalMode,
        setAuthModalMode,
        openLoginModal,
        openRegisterModal,
        login,
        register,
        requestOtp,
        verifyOtp,
        forgotPassword,
        resetPassword,
        logout,
        updateUserProfile,
        addAddress,
        updateAddress,
        removeAddress,
        setDefaultAddress,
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
