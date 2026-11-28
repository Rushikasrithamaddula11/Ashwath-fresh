import React, { createContext, useContext, useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db, isFirebaseConfigured } from '../firebase/config';
import { doc, getDoc } from 'firebase/firestore';
import {
  registerCustomer,
  loginCustomer,
  loginAdmin,
  loginDeliveryPartner,
  logoutUser,
  getCurrentLocalUser,
  resetPasswordService,
  setupPhoneRecaptcha,
  sendPhoneOtpService,
  verifyPhoneOtpService,
  updateUserProfileService,
} from '../firebase/authService';

const AuthContext = createContext();

const RECENTLY_VIEWED_KEY = 'ashwath_recently_viewed';

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null); // 'customer' | 'admin' | 'delivery' | null
  const [loading, setLoading] = useState(true);
  const [recentlyViewed, setRecentlyViewed] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, async (user) => {
        if (user) {
          try {
            if (db) {
              const docSnap = await getDoc(doc(db, 'users', user.uid));
              if (docSnap.exists()) {
                const data = docSnap.data();
                setCurrentUser({ ...user, ...data, uid: user.uid });
                setUserRole(data.role || 'customer');
              } else {
                setCurrentUser(user);
                setUserRole('customer');
              }
            } else {
              setCurrentUser(user);
              setUserRole('customer');
            }
          } catch (e) {
            console.error('Error fetching user profile in auth state change:', e);
            setCurrentUser(user);
            setUserRole('customer');
          }
        } else {
          const localUser = getCurrentLocalUser();
          if (localUser && (localUser.role === 'admin' || localUser.role === 'delivery')) {
            setCurrentUser(localUser);
            setUserRole(localUser.role);
          } else {
            setCurrentUser(null);
            setUserRole(null);
          }
        }
        setLoading(false);
      });
      return () => unsubscribe();
    } else {
      const localUser = getCurrentLocalUser();
      if (localUser) {
        setCurrentUser(localUser);
        setUserRole(localUser.role || 'customer');
      }
      setLoading(false);
    }
  }, []);

  const signup = async (userData) => {
    setLoading(true);
    try {
      const res = await registerCustomer(userData);
      setCurrentUser(res.user);
      setUserRole('customer');
      return res;
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await loginCustomer(email, password);
      setCurrentUser(res.user);
      setUserRole(res.profile?.role || 'customer');
      return res;
    } finally {
      setLoading(false);
    }
  };

  const sendOtp = async (phoneNumber, recaptchaContainerId) => {
    const verifier = setupPhoneRecaptcha(recaptchaContainerId);
    return await sendPhoneOtpService(phoneNumber, verifier);
  };

  const verifyOtp = async (confirmationResult, code, name = '') => {
    setLoading(true);
    try {
      const res = await verifyPhoneOtpService(confirmationResult, code, name);
      setCurrentUser(res.user);
      setUserRole(res.profile?.role || 'customer');
      return res;
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (email) => {
    return await resetPasswordService(email);
  };

  const adminLogin = async (email, password) => {
    setLoading(true);
    try {
      const res = await loginAdmin(email, password);
      setCurrentUser(res.user);
      setUserRole('admin');
      return res;
    } finally {
      setLoading(false);
    }
  };

  const deliveryLogin = async (email, password) => {
    setLoading(true);
    try {
      const res = await loginDeliveryPartner(email, password);
      setCurrentUser(res.user);
      setUserRole('delivery');
      return res;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await logoutUser();
      setCurrentUser(null);
      setUserRole(null);
    } finally {
      setLoading(false);
    }
  };

  const updateProfileData = async (updates) => {
    if (!currentUser?.uid) return null;
    await updateUserProfileService(currentUser.uid, updates);
    setCurrentUser((prev) => (prev ? { ...prev, ...updates } : prev));
    return updates;
  };

  // Addresses management
  const addresses = currentUser?.addresses || [];

  const saveAddresses = async (nextAddresses) => {
    if (!currentUser?.uid) return;
    await updateProfileData({ addresses: nextAddresses });
  };

  const addAddress = async (addr) => {
    const id = addr.id || `addr-${Date.now()}`;
    const newAddr = { ...addr, id };
    let nextList = [...addresses.filter((a) => a.id !== id)];
    if (newAddr.isDefault || nextList.length === 0) {
      newAddr.isDefault = true;
      nextList = nextList.map((a) => ({ ...a, isDefault: false }));
    }
    nextList.unshift(newAddr);
    await saveAddresses(nextList);
    return newAddr;
  };

  const deleteAddress = async (addrId) => {
    let nextList = addresses.filter((a) => a.id !== addrId);
    if (nextList.length > 0 && !nextList.some((a) => a.isDefault)) {
      nextList[0] = { ...nextList[0], isDefault: true };
    }
    await saveAddresses(nextList);
  };

  const setDefaultAddress = async (addrId) => {
    const nextList = addresses.map((a) => ({ ...a, isDefault: a.id === addrId }));
    await saveAddresses(nextList);
  };

  // Wishlist management (works both logged in and locally)
  const [guestWishlist, setGuestWishlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('ashwath_guest_wishlist') || '[]');
    } catch {
      return [];
    }
  });

  const wishlist = currentUser ? currentUser.wishlist || [] : guestWishlist;

  const toggleWishlist = async (productId) => {
    const exists = wishlist.includes(productId);
    const next = exists ? wishlist.filter((id) => id !== productId) : [productId, ...wishlist];
    if (currentUser?.uid) {
      await updateProfileData({ wishlist: next });
    } else {
      setGuestWishlist(next);
      localStorage.setItem('ashwath_guest_wishlist', JSON.stringify(next));
    }
    return !exists;
  };

  const isInWishlist = (productId) => wishlist.includes(productId);

  const addRecentlyViewed = (productId) => {
    if (!productId) return;
    setRecentlyViewed((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 8);
      localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
      return next;
    });
  };

  const value = {
    currentUser,
    userRole,
    isAdmin: userRole === 'admin',
    isCustomer: userRole === 'customer',
    isDeliveryPartner: userRole === 'delivery',
    loading,
    signup,
    login,
    sendOtp,
    verifyOtp,
    resetPassword,
    adminLogin,
    deliveryLogin,
    logout,
    updateProfileData,
    addresses,
    addAddress,
    deleteAddress,
    setDefaultAddress,
    wishlist,
    toggleWishlist,
    isInWishlist,
    recentlyViewed,
    addRecentlyViewed,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
