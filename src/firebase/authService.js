import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  sendPasswordResetEmail,
  RecaptchaVerifier,
  signInWithPhoneNumber,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from './config';

const LOCAL_USER_KEY = 'ashwath_current_user';
const LOCAL_USERS_DB_KEY = 'ashwath_users_db';
const DEMO_ADMIN_EMAIL = 'admin@ashwathfresh.com';
const DEMO_ADMIN_PASSWORD = 'admin123';
const DEMO_DELIVERY_EMAIL = 'delivery@ashwathfresh.com';
const DEMO_DELIVERY_PASSWORD = 'delivery123';

const getLocalUsersDb = () => {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_USERS_DB_KEY) || '{}');
  } catch {
    return {};
  }
};

const saveLocalUserRecord = (profile) => {
  try {
    const dbMap = getLocalUsersDb();
    dbMap[profile.uid] = profile;
    localStorage.setItem(LOCAL_USERS_DB_KEY, JSON.stringify(dbMap));
  } catch (e) {
    console.warn('Could not save local user DB:', e);
  }
};

const createDemoAdminProfile = (email = DEMO_ADMIN_EMAIL) => ({
  uid: 'demo-admin-999',
  name: 'Store Admin',
  email,
  phone: '9346763478',
  role: 'admin',
  addresses: [],
  wishlist: [],
  createdAt: new Date().toISOString(),
});

const createDemoDeliveryProfile = (email = DEMO_DELIVERY_EMAIL) => ({
  uid: 'demo-delivery-001',
  name: 'Ravi Teja',
  email,
  phone: '9876543210',
  role: 'delivery',
  vehicleType: 'Electric Scooter',
  vehicleNumber: 'TS 07 AF 4521',
  addresses: [],
  wishlist: [],
  createdAt: new Date().toISOString(),
});

export const registerCustomer = async ({ name, email, phone, password }) => {
  if (isFirebaseConfigured && auth) {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    await updateProfile(user, { displayName: name });

    const userProfile = {
      uid: user.uid,
      name,
      email,
      phone,
      role: 'customer',
      photoURL: '',
      addresses: [],
      wishlist: [],
      fcmTokens: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (db) {
      await setDoc(doc(db, 'users', user.uid), userProfile, { merge: true });
    }

    return { user: { ...user, ...userProfile }, profile: userProfile };
  }

  const fakeUid = `user-${Date.now()}`;
  const userProfile = {
    uid: fakeUid,
    name,
    email,
    phone,
    role: 'customer',
    photoURL: '',
    addresses: [],
    wishlist: [],
    createdAt: new Date().toISOString(),
  };
  saveLocalUserRecord(userProfile);
  localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(userProfile));
  return { user: userProfile, profile: userProfile };
};

export const loginCustomer = async (email, password) => {
  if (isFirebaseConfigured && auth) {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    let profile = {
      uid: user.uid,
      name: user.displayName || email.split('@')[0],
      email: user.email,
      phone: user.phoneNumber || '',
      role: 'customer',
      addresses: [],
      wishlist: [],
    };
    if (db) {
      const docSnap = await getDoc(doc(db, 'users', user.uid));
      if (docSnap.exists()) {
        profile = { ...profile, ...docSnap.data() };
      } else {
        await setDoc(doc(db, 'users', user.uid), {
          ...profile,
          createdAt: new Date().toISOString(),
        });
      }
    }
    return { user: { ...user, ...profile }, profile };
  }

  const existing = Object.values(getLocalUsersDb()).find(
    (u) => u.email?.toLowerCase() === email.trim().toLowerCase()
  );
  const userProfile = existing || {
    uid: 'demo-customer-123',
    name: email.split('@')[0] || 'Demo Customer',
    email,
    phone: '9346763478',
    role: 'customer',
    addresses: [
      {
        id: 'addr-default-1',
        label: 'Home',
        fullName: email.split('@')[0] || 'Demo Customer',
        phone: '9346763478',
        houseNo: 'Plot 32, H.No 7-2-32/P',
        street: 'Road No 5',
        area: 'Durga Nagar, Bairamalguda',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500079',
        isDefault: true,
      },
    ],
    wishlist: [],
    createdAt: new Date().toISOString(),
  };
  saveLocalUserRecord(userProfile);
  localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(userProfile));
  return { user: userProfile, profile: userProfile };
};

export const resetPasswordService = async (email) => {
  if (isFirebaseConfigured && auth) {
    await sendPasswordResetEmail(auth, email);
    return { success: true, message: 'Password reset link sent to your email.' };
  }
  return {
    success: true,
    message: 'Password reset email simulated in local demo mode. Configure Firebase Auth for live emails.',
  };
};

export const setupPhoneRecaptcha = (containerId) => {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase Phone OTP requires Firebase configuration in .env.');
  }
  if (window.ashwathRecaptchaVerifier) {
    try {
      window.ashwathRecaptchaVerifier.clear();
    } catch {
      // ignore
    }
  }
  const verifier = new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
  });
  window.ashwathRecaptchaVerifier = verifier;
  return verifier;
};

export const sendPhoneOtpService = async (phoneNumber, recaptchaVerifier) => {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase Phone OTP requires Firebase Authentication to be configured.');
  }
  const formatted = phoneNumber.startsWith('+') ? phoneNumber : `+91${phoneNumber.replace(/\D/g, '').slice(-10)}`;
  return await signInWithPhoneNumber(auth, formatted, recaptchaVerifier);
};

export const verifyPhoneOtpService = async (confirmationResult, otpCode, name = '') => {
  const credential = await confirmationResult.confirm(otpCode);
  const user = credential.user;
  let profile = {
    uid: user.uid,
    name: name || user.displayName || 'Ashwath Customer',
    email: user.email || '',
    phone: user.phoneNumber || '',
    role: 'customer',
    addresses: [],
    wishlist: [],
    createdAt: new Date().toISOString(),
  };

  if (db) {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (snap.exists()) {
      profile = { ...profile, ...snap.data() };
    } else {
      await setDoc(doc(db, 'users', user.uid), profile, { merge: true });
    }
  }
  return { user: { ...user, ...profile }, profile };
};

export const loginAdmin = async (email, password) => {
  if (!isFirebaseConfigured && email.trim().toLowerCase() === DEMO_ADMIN_EMAIL && password === DEMO_ADMIN_PASSWORD) {
    const adminProfile = createDemoAdminProfile(DEMO_ADMIN_EMAIL);
    localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(adminProfile));
    return { user: adminProfile, profile: adminProfile };
  }

  if (isFirebaseConfigured && auth) {
    // Allow demo credentials only if Firebase isn't strict or matching Firebase user
    if (email.trim().toLowerCase() === DEMO_ADMIN_EMAIL && password === DEMO_ADMIN_PASSWORD) {
      try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        if (db) {
          const docSnap = await getDoc(doc(db, 'users', user.uid));
          if (docSnap.exists() && docSnap.data().role === 'admin') {
            return { user: { ...user, ...docSnap.data() }, profile: docSnap.data() };
          }
        }
      } catch {
        // Fallback for local preview if admin account wasn't created in Firebase yet
        const adminProfile = createDemoAdminProfile(DEMO_ADMIN_EMAIL);
        localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(adminProfile));
        return { user: adminProfile, profile: adminProfile };
      }
    }

    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    if (db) {
      const docSnap = await getDoc(doc(db, 'users', user.uid));
      if (docSnap.exists() && docSnap.data().role === 'admin') {
        return { user: { ...user, ...docSnap.data() }, profile: docSnap.data() };
      }
      throw new Error('Unauthorized: Admin role required in Firestore users collection.');
    }
    return { user, profile: { role: 'admin' } };
  }

  throw new Error('Invalid Admin Credentials. Demo: admin@ashwathfresh.com / admin123');
};

export const loginDeliveryPartner = async (email, password) => {
  if (!isFirebaseConfigured && email.trim().toLowerCase() === DEMO_DELIVERY_EMAIL && password === DEMO_DELIVERY_PASSWORD) {
    const dpProfile = createDemoDeliveryProfile(DEMO_DELIVERY_EMAIL);
    localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(dpProfile));
    return { user: dpProfile, profile: dpProfile };
  }

  if (isFirebaseConfigured && auth) {
    if (email.trim().toLowerCase() === DEMO_DELIVERY_EMAIL && password === DEMO_DELIVERY_PASSWORD) {
      try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        if (db) {
          const docSnap = await getDoc(doc(db, 'users', user.uid));
          if (docSnap.exists() && ['delivery', 'admin'].includes(docSnap.data().role)) {
            return { user: { ...user, ...docSnap.data() }, profile: docSnap.data() };
          }
        }
      } catch {
        const dpProfile = createDemoDeliveryProfile(DEMO_DELIVERY_EMAIL);
        localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(dpProfile));
        return { user: dpProfile, profile: dpProfile };
      }
    }

    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    if (db) {
      const docSnap = await getDoc(doc(db, 'users', user.uid));
      if (docSnap.exists() && ['delivery', 'admin'].includes(docSnap.data().role)) {
        return { user: { ...user, ...docSnap.data() }, profile: docSnap.data() };
      }
      throw new Error('Unauthorized: Delivery Partner role required.');
    }
    return { user, profile: { role: 'delivery' } };
  }

  throw new Error('Invalid Delivery Partner Credentials. Demo: delivery@ashwathfresh.com / delivery123');
};

export const updateUserProfileService = async (uid, updates) => {
  const now = new Date().toISOString();
  const payload = { ...updates, updatedAt: now };

  if (isFirebaseConfigured && db && uid && !uid.startsWith('demo-') && !uid.startsWith('user-')) {
    await setDoc(doc(db, 'users', uid), payload, { merge: true });
    if (auth?.currentUser && (updates.name || updates.photoURL)) {
      await updateProfile(auth.currentUser, {
        displayName: updates.name || auth.currentUser.displayName,
        photoURL: updates.photoURL || auth.currentUser.photoURL,
      });
    }
  }

  const localUser = getCurrentLocalUser();
  if (localUser && localUser.uid === uid) {
    const merged = { ...localUser, ...payload };
    localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(merged));
    saveLocalUserRecord(merged);
  }
  return payload;
};

export const logoutUser = async () => {
  if (isFirebaseConfigured && auth) {
    try {
      await signOut(auth);
    } catch (e) {
      console.error('Logout error:', e);
    }
  }
  localStorage.removeItem(LOCAL_USER_KEY);
};

export const getCurrentLocalUser = () => {
  try {
    const saved = localStorage.getItem(LOCAL_USER_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
};
