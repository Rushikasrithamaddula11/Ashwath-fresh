import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/config';
import { LiveLocation } from '../types/ecommerce';

const LOCAL_LIVE_LOC_KEY = 'ashwath_live_locations_v2';

const getLocalLocationsMap = (): Record<string, LiveLocation> => {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_LIVE_LOC_KEY) || '{}');
  } catch {
    return {};
  }
};

const saveLocalLocation = (orderId: string, payload: LiveLocation) => {
  try {
    const map = getLocalLocationsMap();
    map[orderId] = payload;
    localStorage.setItem(LOCAL_LIVE_LOC_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
};

export const publishLiveLocation = async (location: LiveLocation) => {
  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'liveLocations', location.orderId), location, { merge: true });
    } catch (err) {
      console.warn('Firestore liveLocation update failed:', err);
    }
  }
  saveLocalLocation(location.orderId, location);
};

export const subscribeToLiveLocation = (
  orderId: string,
  callback: (loc: LiveLocation | null) => void
) => {
  if (!orderId) return () => {};

  if (isFirebaseConfigured && db) {
    return onSnapshot(
      doc(db, 'liveLocations', orderId),
      (snap) => {
        if (snap.exists()) {
          callback(snap.data() as LiveLocation);
        } else {
          callback(null);
        }
      },
      (err) => console.warn('liveLocation snapshot error:', err)
    );
  }

  // LocalStorage fallback (updates across tabs on the same browser)
  const current = getLocalLocationsMap()[orderId] || null;
  callback(current);

  const onStorage = (e: StorageEvent) => {
    if (e.key === LOCAL_LIVE_LOC_KEY) {
      const updatedMap = JSON.parse(e.newValue || '{}');
      callback(updatedMap[orderId] || null);
    }
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
};

/**
 * Starts device GPS sharing using browser Geolocation API (`navigator.geolocation.watchPosition`)
 * with explicit user/partner permission. Never invents fake GPS coordinates.
 */
export const startGpsTrackingWatch = (
  orderId: string,
  partnerId: string,
  partnerName: string,
  onLocation: (loc: LiveLocation) => void,
  onError: (errMsg: string) => void
): number | null => {
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    onError('Geolocation is not supported on this browser/device.');
    return null;
  }

  const watchId = navigator.geolocation.watchPosition(
    async (position) => {
      const loc: LiveLocation = {
        orderId,
        partnerId,
        partnerName,
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        heading: position.coords.heading,
        speed: position.coords.speed,
        accuracy: position.coords.accuracy,
        active: true,
        updatedAt: new Date().toISOString(),
      };
      await publishLiveLocation(loc);
      onLocation(loc);
    },
    (geoError) => {
      let msg = 'Unable to acquire GPS location.';
      if (geoError.code === geoError.PERMISSION_DENIED) {
        msg = 'Location permission denied. Please allow GPS access in browser settings to share live tracking.';
      } else if (geoError.code === geoError.POSITION_UNAVAILABLE) {
        msg = 'GPS signal unavailable. Ensure device Location Services are turned on.';
      } else if (geoError.code === geoError.TIMEOUT) {
        msg = 'Location request timed out. Retrying...';
      }
      onError(msg);
    },
    {
      enableHighAccuracy: true,
      maximumAge: 5000,
      timeout: 15000,
    }
  );

  return watchId;
};

export const stopGpsTrackingWatch = async (
  orderId: string,
  watchId: number | null
) => {
  if (watchId !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
    navigator.geolocation.clearWatch(watchId);
  }
  const map = getLocalLocationsMap();
  const prev = map[orderId];
  if (isFirebaseConfigured && db && orderId) {
    try {
      await setDoc(
        doc(db, 'liveLocations', orderId),
        { active: false, updatedAt: new Date().toISOString() },
        { merge: true }
      );
    } catch {
      // ignore
    }
  }
  if (prev) {
    saveLocalLocation(orderId, { ...prev, active: false, updatedAt: new Date().toISOString() });
  }
};
