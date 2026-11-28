import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { getToken, onMessage } from 'firebase/messaging';
import { db, isFirebaseConfigured, getFirebaseMessaging, firebaseConfig } from '../firebase/config';
import { getNotificationsService, markNotificationReadService } from '../firebase/storeService';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { NotificationItem } from '../types/ecommerce';

const NotificationContext = createContext<any>(null);

export const NotificationProvider = ({ children }: { children: React.ReactNode }) => {
  const { currentUser, updateProfileData } = useAuth();
  const toast = useToast();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const refreshNotifications = useCallback(async () => {
    if (!currentUser?.uid) {
      setNotifications([]);
      return;
    }
    const list = await getNotificationsService(currentUser.uid);
    setNotifications(list);
  }, [currentUser?.uid]);

  useEffect(() => {
    if (!currentUser?.uid) {
      setNotifications([]);
      return;
    }

    if (isFirebaseConfigured && db) {
      const q = query(collection(db, 'notifications'), where('userId', '==', currentUser.uid));
      const unsubscribe = onSnapshot(
        q,
        (snap) => {
          const list = snap.docs
            .map((d) => ({ id: d.id, ...d.data() } as NotificationItem))
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          setNotifications(list);
        },
        () => {
          refreshNotifications();
        }
      );
      return () => unsubscribe();
    } else {
      refreshNotifications();
      const onStorage = (e: StorageEvent) => {
        if (e.key === 'ashwath_notifications_v2') refreshNotifications();
      };
      window.addEventListener('storage', onStorage);
      return () => window.removeEventListener('storage', onStorage);
    }
  }, [currentUser?.uid, refreshNotifications]);

  // Foreground FCM Listener
  useEffect(() => {
    let unsubMsg: (() => void) | undefined;
    (async () => {
      const messaging = await getFirebaseMessaging();
      if (!messaging) return;
      unsubMsg = onMessage(messaging, (payload) => {
        const title = payload.notification?.title || 'Order Update';
        const body = payload.notification?.body || '';
        toast?.info(`${title}: ${body}`);
      });
    })();
    return () => {
      if (unsubMsg) unsubMsg();
    };
  }, [toast]);

  const requestPushPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      toast?.warning('Push notifications are not supported on this browser.');
      return false;
    }
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      toast?.warning('Notification permission was declined.');
      return false;
    }

    const messaging = await getFirebaseMessaging();
    const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
    if (messaging && vapidKey && 'serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
        reg.active?.postMessage({ type: 'INIT_FIREBASE', config: firebaseConfig });
        const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: reg });
        if (token && currentUser?.uid) {
          const existingTokens = currentUser.fcmTokens || [];
          if (!existingTokens.includes(token)) {
            await updateProfileData({ fcmTokens: [...existingTokens, token] });
          }
        }
      } catch (err) {
        console.warn('FCM registration skipped:', err);
      }
    }

    toast?.success('Order notifications enabled!');
    return true;
  };

  const markAsRead = async (notifId: string) => {
    await markNotificationReadService(notifId);
    setNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)));
  };

  const markAllAsRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    await Promise.all(unread.map((n) => markNotificationReadService(n.id)));
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        refreshNotifications,
        requestPushPermission,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
