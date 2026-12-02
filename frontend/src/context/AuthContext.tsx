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
  authModalMode: 'login' | 'register';
  setAuthModalMode: (mode: 'login' | 'register') => void;
  openLoginModal: () => void;
  openRegisterModal: () => void;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (email: string, password: string, displayName: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  loginAsDemoAdmin: () => Promise<void>;
  loginAsDemoCustomer: () => Promise<void>;
  updateUserProfile: (data: Partial<UserProfile>) => Promise<void>;
  addAddress: (address: Omit<Address, 'id'>) => Promise<void>;
  removeAddress: (id: string) => Promise<void>;
  setDefaultAddress: (id: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_USER_KEY = 'grace_user_session';
const LOCAL_STORAGE_USERS_DB_KEY = 'grace_registered_users';

const DEMO_ADMIN: UserProfile = {
  uid: 'admin-001',
  email: 'admin@gracecosmetics.com',
  displayName: 'Grace Admin',
  role: 'admin',
  phone: '+91 98765 43210',
  createdAt: '2026-01-01T00:00:00.000Z',
  addresses: [
    {
      id: 'addr-admin-1',
      fullName: 'Grace Cosmetics Store Admin',
      phone: '+91 98765 43210',
      streetAddress: 'Grace Beauty Studio, Luxury Lane 14',
      apartment: 'Suite 401',
      city: 'Kochi',
      state: 'Kerala',
      postalCode: '682001',
      country: 'India',
      isDefault: true,
    },
  ],
};

const DEMO_CUSTOMER: UserProfile = {
  uid: 'cust-101',
  email: 'aisha.sharma@example.com',
  displayName: 'Aisha Sharma',
  role: 'customer',
  phone: '+91 91234 56789',
  createdAt: '2026-02-15T00:00:00.000Z',
  addresses: [
    {
      id: 'addr-cust-1',
      fullName: 'Aisha Sharma',
      phone: '+91 91234 56789',
      streetAddress: '702 Lotus Boulevard, Marine Drive',
      apartment: 'Tower B, 7th Floor',
      city: 'Kochi',
      state: 'Kerala',
      postalCode: '682011',
      country: 'India',
      isDefault: true,
    },
  ],
};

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
      const saved = localStorage.getItem(LOCAL_STORAGE_USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');

  useEffect(() => {
    if (user) {
      localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(LOCAL_STORAGE_USER_KEY);
    }
  }, [user]);

  // Restore session from FastAPI JWT token or Firebase on mount
  useEffect(() => {
    const token = localStorage.getItem('grace_auth_token');
    if (token) {
      api.auth
        .getMe()
        .then((remoteUser) => {
          setUser(mapApiUser(remoteUser));
        })
        .catch(() => {
          // Keep cached demo user if backend is offline
        })
        .finally(() => setIsLoading(false));
      return;
    }

    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        if (firebaseUser) {
          const isAdminUser = firebaseUser.email?.toLowerCase().includes('admin');
          const profile: UserProfile = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Member',
            role: isAdminUser ? 'admin' : 'customer',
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

  const getLocalUsers = (): UserProfile[] => {
    try {
      const data = localStorage.getItem(LOCAL_STORAGE_USERS_DB_KEY);
      return data ? JSON.parse(data) : [DEMO_ADMIN, DEMO_CUSTOMER];
    } catch {
      return [DEMO_ADMIN, DEMO_CUSTOMER];
    }
  };

  const saveLocalUsers = (users: UserProfile[]) => {
    try {
      localStorage.setItem(LOCAL_STORAGE_USERS_DB_KEY, JSON.stringify(users));
    } catch (e) {
      console.error('Failed to save users database', e);
    }
  };

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);

    // 1. Try FastAPI backend JWT login
    try {
      const res = await api.auth.login(email.trim(), password);
      if (res?.user) {
        setUser(mapApiUser(res.user));
        setIsAuthModalOpen(false);
        setIsLoading(false);
        return { success: true };
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.toLowerCase().includes('incorrect email or password')) {
        setIsLoading(false);
        return { success: false, error: msg };
      }
      // Network error / offline -> fall through to Firebase / local demo
    }

    // 2. Try Firebase if active
    if (isFirebaseConfigured && auth) {
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const isAdminUser = cred.user.email?.toLowerCase().includes('admin');
        const loggedProfile: UserProfile = {
          uid: cred.user.uid,
          email: cred.user.email || '',
          displayName: cred.user.displayName || email.split('@')[0],
          role: isAdminUser ? 'admin' : 'customer',
          addresses: [],
          createdAt: new Date().toISOString(),
        };
        setUser(loggedProfile);
        setIsAuthModalOpen(false);
        setIsLoading(false);
        return { success: true };
      } catch (err: any) {
        setIsLoading(false);
        return { success: false, error: err.message || 'Failed to sign in' };
      }
    }

    // 3. Offline local fallback
    const users = getLocalUsers();
    const cleanEmail = email.trim().toLowerCase();
    const existing = users.find((u) => u.email.toLowerCase() === cleanEmail);

    if (existing) {
      setUser(existing);
      setIsAuthModalOpen(false);
      setIsLoading(false);
      return { success: true };
    }

    const newProfile: UserProfile = {
      uid: 'user-' + Date.now(),
      email: email.trim(),
      displayName: email.split('@')[0],
      role: cleanEmail.includes('admin') ? 'admin' : 'customer',
      addresses: [],
      createdAt: new Date().toISOString(),
    };
    saveLocalUsers([...users, newProfile]);
    setUser(newProfile);
    setIsAuthModalOpen(false);
    setIsLoading(false);
    return { success: true };
  };

  const register = async (
    email: string,
    password: string,
    displayName: string
  ): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);

    // 1. Try FastAPI backend registration
    try {
      const res = await api.auth.register({
        email: email.trim(),
        password,
        display_name: displayName.trim() || email.split('@')[0],
      });
      if (res?.user) {
        setUser(mapApiUser(res.user));
        setIsAuthModalOpen(false);
        setIsLoading(false);
        return { success: true };
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.toLowerCase().includes('already exists')) {
        setIsLoading(false);
        return { success: false, error: msg };
      }
    }

    // 2. Firebase fallback
    if (isFirebaseConfigured && auth) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateFirebaseProfile(cred.user, { displayName });
        const newProfile: UserProfile = {
          uid: cred.user.uid,
          email: cred.user.email || '',
          displayName,
          role: email.toLowerCase().includes('admin') ? 'admin' : 'customer',
          addresses: [],
          createdAt: new Date().toISOString(),
        };
        setUser(newProfile);
        setIsAuthModalOpen(false);
        setIsLoading(false);
        return { success: true };
      } catch (err: any) {
        setIsLoading(false);
        return { success: false, error: err.message || 'Registration failed' };
      }
    }

    // 3. Offline local fallback
    const users = getLocalUsers();
    const cleanEmail = email.trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      setIsLoading(false);
      return { success: false, error: 'An account with this email already exists.' };
    }

    const newProfile: UserProfile = {
      uid: 'user-' + Date.now(),
      email: email.trim(),
      displayName: displayName.trim() || email.split('@')[0],
      role: cleanEmail.includes('admin') ? 'admin' : 'customer',
      addresses: [],
      createdAt: new Date().toISOString(),
    };
    saveLocalUsers([...users, newProfile]);
    setUser(newProfile);
    setIsAuthModalOpen(false);
    setIsLoading(false);
    return { success: true };
  };

  const logout = async (): Promise<void> => {
    api.auth.logout();
    if (isFirebaseConfigured && auth) {
      try {
        await signOut(auth);
      } catch (e) {
        console.warn('Signout error', e);
      }
    }
    setUser(null);
  };

  const loginAsDemoAdmin = async () => {
    try {
      const res = await api.auth.login('admin@gracecosmetics.com', 'admin123');
      if (res?.user) {
        setUser(mapApiUser(res.user));
        setIsAuthModalOpen(false);
        return;
      }
    } catch {
      // Offline fallback
    }
    setUser(DEMO_ADMIN);
    setIsAuthModalOpen(false);
  };

  const loginAsDemoCustomer = async () => {
    try {
      const res = await api.auth.login('aisha.sharma@example.com', 'customer123');
      if (res?.user) {
        setUser(mapApiUser(res.user));
        setIsAuthModalOpen(false);
        return;
      }
    } catch {
      // Offline fallback
    }
    setUser(DEMO_CUSTOMER);
    setIsAuthModalOpen(false);
  };

  const updateUserProfile = async (data: Partial<UserProfile>) => {
    if (!user) return;
    const updated = { ...user, ...data };
    setUser(updated);

    const token = localStorage.getItem('grace_auth_token');
    if (token && (data.displayName !== undefined || data.phone !== undefined)) {
      try {
        const res = await api.auth.updateProfile({
          display_name: data.displayName,
          phone: data.phone,
        });
        setUser(mapApiUser(res));
      } catch {
        // Keep optimistic local update
      }
    }

    const users = getLocalUsers();
    const idx = users.findIndex((u) => u.uid === user.uid);
    if (idx !== -1) {
      users[idx] = updated;
      saveLocalUsers(users);
    }
  };

  const addAddress = async (addressData: Omit<Address, 'id'>) => {
    if (!user) return;

    const token = localStorage.getItem('grace_auth_token');
    if (token) {
      try {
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
        return;
      } catch {
        // Offline fallback
      }
    }

    const newAddress: Address = {
      ...addressData,
      id: 'addr-' + Date.now(),
      isDefault: user.addresses.length === 0 ? true : Boolean(addressData.isDefault),
    };

    let updatedAddresses = [...user.addresses];
    if (newAddress.isDefault) {
      updatedAddresses = updatedAddresses.map((a) => ({ ...a, isDefault: false }));
    }
    updatedAddresses.push(newAddress);

    await updateUserProfile({ addresses: updatedAddresses });
  };

  const removeAddress = async (id: string) => {
    if (!user) return;
    const token = localStorage.getItem('grace_auth_token');
    if (token) {
      try {
        await api.auth.deleteAddress(id);
      } catch {
        // Offline fallback
      }
    }
    const filtered = user.addresses.filter((a) => a.id !== id);
    if (filtered.length > 0 && !filtered.some((a) => a.isDefault)) {
      filtered[0].isDefault = true;
    }
    setUser({ ...user, addresses: filtered });
  };

  const setDefaultAddress = async (id: string) => {
    if (!user) return;
    const token = localStorage.getItem('grace_auth_token');
    if (token) {
      try {
        await api.auth.setDefaultAddress(id);
      } catch {
        // Offline fallback
      }
    }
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
        logout,
        loginAsDemoAdmin,
        loginAsDemoCustomer,
        updateUserProfile,
        addAddress,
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
