import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  writeBatch,
  runTransaction,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './config';
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  INITIAL_SAMPLE_ORDERS,
  INITIAL_COUPONS,
  INITIAL_DELIVERY_PARTNERS,
  INITIAL_REVIEWS,
} from './seedData';

const STORAGE_KEYS = {
  PRODUCTS: 'ashwath_products_v2',
  DELETED_PRODUCTS: 'ashwath_deleted_product_ids',
  CATEGORIES: 'ashwath_categories_v2',
  ORDERS: 'ashwath_orders_v2',
  SETTINGS: 'ashwath_settings_v2',
  COUPONS: 'ashwath_coupons_v2',
  PARTNERS: 'ashwath_delivery_partners_v2',
  REVIEWS: 'ashwath_reviews_v2',
  PAYMENTS: 'ashwath_payments_v2',
  TRANSACTIONS: 'ashwath_transactions_v2',
  NOTIFICATIONS: 'ashwath_notifications_v2',
  SUBSCRIBERS: 'ashwath_subscribers_v2',
};

const getLocalData = (key, initial) => {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) {
      localStorage.setItem(key, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(saved);
  } catch (e) {
    console.error(`Error reading ${key} from localStorage:`, e);
    return initial;
  }
};

const setLocalData = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error(`Error writing ${key} to localStorage:`, e);
  }
};

const hasLegacyAddress = (addr = {}) => {
  const combined = `${addr.fullAddress || ''} ${addr.businessAddress || ''} ${addr.originLocation || ''} ${addr.area || ''} ${addr.pincode || ''}`.toLowerCase();
  return (
    combined.includes('bairamalguda') ||
    combined.includes('durga nagar') ||
    combined.includes('7-2-32') ||
    combined.includes('500079') ||
    combined.includes('tadakanapally') ||
    combined.includes('kurnool')
  );
};

const normalizeSettings = (settings) => {
  const merged = {
    ...INITIAL_SETTINGS,
    ...settings,
    address: {
      ...INITIAL_SETTINGS.address,
      ...(settings?.address || {}),
    },
  };

  if (hasLegacyAddress(merged.address)) {
    merged.address = { ...INITIAL_SETTINGS.address };
  }

  return merged;
};

const slugify = (text = '') =>
  text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

// ----------------------------------------------------
// SEED DATABASE
// ----------------------------------------------------
export const seedDatabase = async () => {
  if (isFirebaseConfigured && db) {
    try {
      const batch = writeBatch(db);

      for (const cat of INITIAL_CATEGORIES) {
        batch.set(doc(db, 'categories', cat.id), cat, { merge: true });
      }
      for (const prod of INITIAL_PRODUCTS) {
        batch.set(doc(db, 'products', prod.id), prod, { merge: true });
      }
      for (const coupon of INITIAL_COUPONS) {
        batch.set(doc(db, 'coupons', coupon.id), coupon, { merge: true });
      }
      for (const partner of INITIAL_DELIVERY_PARTNERS) {
        batch.set(doc(db, 'deliveryPartners', partner.id), partner, { merge: true });
      }
      for (const review of INITIAL_REVIEWS) {
        batch.set(doc(db, 'reviews', review.id), review, { merge: true });
      }
      batch.set(doc(db, 'storeSettings', 'store'), INITIAL_SETTINGS, { merge: true });
      batch.set(doc(db, 'settings', 'store'), INITIAL_SETTINGS, { merge: true });

      await batch.commit();
      return { success: true, message: 'Firebase database seeded with fruit catalog, coupons, partners & settings!' };
    } catch (err) {
      console.error('Error seeding Firebase database:', err);
      throw err;
    }
  } else {
    setLocalData(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES);
    setLocalData(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
    setLocalData(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS);
    setLocalData(STORAGE_KEYS.COUPONS, INITIAL_COUPONS);
    setLocalData(STORAGE_KEYS.PARTNERS, INITIAL_DELIVERY_PARTNERS);
    setLocalData(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS);
    setLocalData(STORAGE_KEYS.ORDERS, INITIAL_SAMPLE_ORDERS);
    return { success: true, message: 'Local store database seeded successfully!' };
  }
};

// ----------------------------------------------------
// CATEGORIES SERVICE
// ----------------------------------------------------
export const getCategoriesService = async () => {
  if (isFirebaseConfigured && db) {
    try {
      const snapshot = await getDocs(collection(db, 'categories'));
      if (snapshot.empty) {
        await seedDatabase();
        const retrySnap = await getDocs(collection(db, 'categories'));
        return retrySnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (a.order || 0) - (b.order || 0));
      }
      return snapshot.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (a.order || 0) - (b.order || 0));
    } catch (e) {
      console.warn('Firestore categories fallback:', e);
    }
  }
  return getLocalData(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES).sort(
    (a, b) => (a.order || 0) - (b.order || 0)
  );
};

export const saveCategoryService = async (categoryData) => {
  const id = categoryData.id || `cat-${Date.now()}`;
  const data = {
    ...categoryData,
    id,
    slug: categoryData.slug || slugify(categoryData.name),
    active: categoryData.active !== undefined ? Boolean(categoryData.active) : true,
    updatedAt: new Date().toISOString(),
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'categories', id), data, { merge: true });
    } catch (e) {
      console.error('Firestore category save failed:', e);
    }
  }

  const list = getLocalData(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES);
  const idx = list.findIndex((c) => c.id === id);
  if (idx >= 0) list[idx] = { ...list[idx], ...data };
  else list.push(data);
  setLocalData(STORAGE_KEYS.CATEGORIES, list);
  return data;
};

export const deleteCategoryService = async (id) => {
  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'categories', id));
    } catch (e) {
      console.error('Firestore category delete failed:', e);
    }
  }
  const list = getLocalData(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES);
  setLocalData(STORAGE_KEYS.CATEGORIES, list.filter((c) => c.id !== id));
  return true;
};

// ----------------------------------------------------
// PRODUCTS SERVICE
// ----------------------------------------------------
export const getProductsService = async () => {
  if (isFirebaseConfigured && db) {
    try {
      const snapshot = await getDocs(collection(db, 'products'));
      if (snapshot.empty) {
        await seedDatabase();
        const retrySnap = await getDocs(collection(db, 'products'));
        return retrySnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
      return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (e) {
      console.warn('Firestore products fallback:', e);
    }
  }
  return getLocalData(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
};

export const saveProductService = async (productData) => {
  const id = productData.id || `prod-${Date.now()}`;
  const now = new Date().toISOString();
  const price = Number(productData.price) || 0;
  const originalPrice = Number(productData.originalPrice) || price;
  const discountPercent =
    originalPrice > price
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : Number(productData.discountPercent || 0);

  const images = Array.isArray(productData.images) && productData.images.length > 0
    ? productData.images
    : productData.imageUrl
      ? [productData.imageUrl]
      : [];

  const data = {
    ...productData,
    id,
    slug: productData.slug || slugify(productData.name),
    originalPrice,
    price,
    discountPercent,
    images,
    imageUrl: productData.imageUrl || images[0] || '',
    stock: Number(productData.stock) || 0,
    featured: Boolean(productData.featured),
    trending: Boolean(productData.trending),
    bestSeller: Boolean(productData.bestSeller),
    active: productData.active !== undefined ? Boolean(productData.active) : true,
    updatedAt: now,
    createdAt: productData.createdAt || now,
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'products', id), data, { merge: true });
    } catch (e) {
      console.error('Firestore product save failed:', e);
    }
  }

  const list = getLocalData(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
  const idx = list.findIndex((p) => p.id === id);
  if (idx >= 0) list[idx] = { ...list[idx], ...data };
  else list.unshift(data);
  setLocalData(STORAGE_KEYS.PRODUCTS, list);
  return data;
};

export const deleteProductService = async (id) => {
  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'products', id));
    } catch (e) {
      console.error('Firestore product delete failed:', e);
    }
  }
  const list = getLocalData(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
  setLocalData(STORAGE_KEYS.PRODUCTS, list.filter((p) => p.id !== id));
  return true;
};

// ----------------------------------------------------
// CARTS SERVICE (PERSISTED IN FIRESTORE PER USER)
// ----------------------------------------------------
export const getUserCartService = async (userId) => {
  if (!userId || !isFirebaseConfigured || !db) return null;
  try {
    const snap = await getDoc(doc(db, 'carts', userId));
    return snap.exists() ? snap.data().items || [] : null;
  } catch {
    return null;
  }
};

export const saveUserCartService = async (userId, items) => {
  if (!userId || !isFirebaseConfigured || !db) return;
  try {
    await setDoc(
      doc(db, 'carts', userId),
      { userId, items, updatedAt: new Date().toISOString() },
      { merge: true }
    );
  } catch (e) {
    console.warn('Could not sync cart to Firestore:', e);
  }
};

// ----------------------------------------------------
// COUPONS SERVICE
// ----------------------------------------------------
export const getCouponsService = async () => {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDocs(collection(db, 'coupons'));
      if (!snap.empty) {
        return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
    } catch (e) {
      console.warn('Firestore coupons fallback:', e);
    }
  }
  return getLocalData(STORAGE_KEYS.COUPONS, INITIAL_COUPONS);
};

export const saveCouponService = async (couponData) => {
  const id = couponData.id || `coup-${Date.now()}`;
  const data = {
    ...couponData,
    id,
    code: couponData.code.trim().toUpperCase(),
    value: Number(couponData.value) || 0,
    minCartValue: Number(couponData.minCartValue) || 0,
    maxDiscount: couponData.maxDiscount ? Number(couponData.maxDiscount) : undefined,
    usageLimit: couponData.usageLimit ? Number(couponData.usageLimit) : undefined,
    usedCount: Number(couponData.usedCount) || 0,
    active: couponData.active !== undefined ? Boolean(couponData.active) : true,
    updatedAt: new Date().toISOString(),
    createdAt: couponData.createdAt || new Date().toISOString(),
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'coupons', id), data, { merge: true });
    } catch (e) {
      console.error('Firestore coupon save failed:', e);
    }
  }

  const list = getLocalData(STORAGE_KEYS.COUPONS, INITIAL_COUPONS);
  const idx = list.findIndex((c) => c.id === id);
  if (idx >= 0) list[idx] = { ...list[idx], ...data };
  else list.unshift(data);
  setLocalData(STORAGE_KEYS.COUPONS, list);
  return data;
};

export const deleteCouponService = async (id) => {
  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'coupons', id));
    } catch (e) {
      console.error('Firestore coupon delete failed:', e);
    }
  }
  const list = getLocalData(STORAGE_KEYS.COUPONS, INITIAL_COUPONS);
  setLocalData(STORAGE_KEYS.COUPONS, list.filter((c) => c.id !== id));
  return true;
};

// ----------------------------------------------------
// REVIEWS SERVICE
// ----------------------------------------------------
export const getReviewsService = async (productId = null) => {
  if (isFirebaseConfigured && db) {
    try {
      const q = productId
        ? query(collection(db, 'reviews'), where('productId', '==', productId))
        : collection(db, 'reviews');
      const snap = await getDocs(q);
      if (!snap.empty) {
        return snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      }
    } catch (e) {
      console.warn('Firestore reviews fallback:', e);
    }
  }
  const all = getLocalData(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS);
  return (productId ? all.filter((r) => r.productId === productId) : all).sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
};

export const addReviewService = async (reviewData) => {
  const id = `rev-${Date.now()}`;
  const data = {
    ...reviewData,
    id,
    rating: Number(reviewData.rating),
    createdAt: new Date().toISOString(),
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'reviews', id), data);
    } catch (e) {
      console.error('Firestore review save failed:', e);
    }
  }

  const list = getLocalData(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS);
  list.unshift(data);
  setLocalData(STORAGE_KEYS.REVIEWS, list);
  return data;
};

// ----------------------------------------------------
// ORDERS, PAYMENTS & TRANSACTIONS SERVICE
// ----------------------------------------------------
export const createLocalFallbackCodOrder = async (orderData) => {
  if ((orderData.subtotal || 0) < 200) {
    throw new Error('Minimum order value is ₹200.');
  }

  const orderId = `ORD-${Date.now().toString().slice(-6)}`;
  const now = new Date().toISOString();

  const newOrder = {
    ...orderData,
    id: orderId,
    orderId,
    paymentMethod: 'COD',
    paymentStatus: 'Pending',
    orderStatus: 'Confirmed',
    timeline: [
      {
        status: 'Confirmed',
        timestamp: now,
        note: 'Cash on Delivery order placed and confirmed',
        actor: 'customer',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  if (isFirebaseConfigured && db) {
    try {
      await runTransaction(db, async (tx) => {
        for (const item of orderData.items || []) {
          const prodRef = doc(db, 'products', item.productId || item.id);
          const prodSnap = await tx.get(prodRef);
          if (prodSnap.exists()) {
            const currentStock = Number(prodSnap.data().stock || 0);
            if (currentStock < item.quantity) {
              throw new Error(`Insufficient stock for ${item.name}`);
            }
            tx.update(prodRef, { stock: currentStock - item.quantity, updatedAt: now });
          }
        }
        tx.set(doc(db, 'orders', orderId), newOrder);
      });
    } catch (e) {
      console.error('Firestore COD order transaction failed:', e);
      throw e;
    }
  }

  // Deduct stock in local storage
  const products = getLocalData(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS);
  for (const item of orderData.items || []) {
    const idx = products.findIndex((p) => p.id === (item.productId || item.id));
    if (idx >= 0) {
      products[idx].stock = Math.max(0, Number(products[idx].stock || 0) - item.quantity);
    }
  }
  setLocalData(STORAGE_KEYS.PRODUCTS, products);

  const orders = getLocalData(STORAGE_KEYS.ORDERS, INITIAL_SAMPLE_ORDERS);
  orders.unshift(newOrder);
  setLocalData(STORAGE_KEYS.ORDERS, orders);

  const payments = getLocalData(STORAGE_KEYS.PAYMENTS, []);
  payments.unshift({
    id: `COD-${orderId}`,
    orderId,
    customerId: orderData.customerId,
    customerName: orderData.customerName,
    amount: orderData.totalAmount,
    currency: 'INR',
    paymentMethod: 'COD',
    paymentStatus: 'Pending',
    createdAt: now,
    updatedAt: now,
  });
  setLocalData(STORAGE_KEYS.PAYMENTS, payments);

  await addNotificationService({
    userId: orderData.customerId,
    title: 'Order Confirmed (COD)',
    message: `Your order ${orderId} for ₹${orderData.totalAmount} is confirmed.`,
    type: 'order',
    orderId,
  });

  return newOrder;
};

export const getOrdersService = async () => {
  if (isFirebaseConfigured && db) {
    try {
      const snapshot = await getDocs(collection(db, 'orders'));
      if (!snapshot.empty) {
        return snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      }
    } catch (e) {
      console.warn('Firestore orders fallback:', e);
    }
  }
  return getLocalData(STORAGE_KEYS.ORDERS, INITIAL_SAMPLE_ORDERS).sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
};

export const getOrderByIdService = async (orderId) => {
  if (isFirebaseConfigured && db) {
    try {
      const docSnap = await getDoc(doc(db, 'orders', orderId));
      if (docSnap.exists()) return { id: docSnap.id, ...docSnap.data() };
    } catch (e) {
      console.warn('Firestore single order fallback:', e);
    }
  }
  const list = getLocalData(STORAGE_KEYS.ORDERS, INITIAL_SAMPLE_ORDERS);
  return list.find((o) => o.orderId === orderId || o.id === orderId) || null;
};

export const subscribeToOrderService = (orderId, callback) => {
  if (isFirebaseConfigured && db && orderId) {
    return onSnapshot(
      doc(db, 'orders', orderId),
      (snap) => {
        if (snap.exists()) callback({ id: snap.id, ...snap.data() });
      },
      (err) => console.warn('Order snapshot error:', err)
    );
  }
  const list = getLocalData(STORAGE_KEYS.ORDERS, INITIAL_SAMPLE_ORDERS);
  const found = list.find((o) => o.orderId === orderId || o.id === orderId);
  if (found) callback(found);
  const handler = (e) => {
    if (e.key === STORAGE_KEYS.ORDERS) {
      const updated = JSON.parse(e.newValue || '[]');
      const item = updated.find((o) => o.orderId === orderId || o.id === orderId);
      if (item) callback(item);
    }
  };
  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
};

export const getCustomerOrdersService = async (customerId, phone, email) => {
  const allOrders = await getOrdersService();
  return allOrders.filter(
    (o) =>
      (customerId && o.customerId === customerId) ||
      (phone && o.phone === phone) ||
      (email && o.email === email)
  );
};

export const updateOrderStatusService = async (orderId, orderStatus, paymentStatus, extraFields = {}) => {
  const now = new Date().toISOString();
  const orders = getLocalData(STORAGE_KEYS.ORDERS, INITIAL_SAMPLE_ORDERS);
  const existing = orders.find((o) => o.orderId === orderId || o.id === orderId);
  const timeline = Array.isArray(existing?.timeline) ? [...existing.timeline] : [];
  if (orderStatus && (!timeline.length || timeline[timeline.length - 1].status !== orderStatus)) {
    timeline.push({
      status: orderStatus,
      timestamp: now,
      note: extraFields.timelineNote || `Status updated to ${orderStatus}`,
    });
  }

  const updates = {
    ...extraFields,
    timeline,
    updatedAt: now,
  };
  if (orderStatus) updates.orderStatus = orderStatus;
  if (paymentStatus) updates.paymentStatus = paymentStatus;
  delete updates.timelineNote;

  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'orders', orderId), updates);
    } catch (e) {
      console.error('Firestore order update failed:', e);
    }
  }

  const idx = orders.findIndex((o) => o.orderId === orderId || o.id === orderId);
  if (idx >= 0) {
    orders[idx] = { ...orders[idx], ...updates };
    setLocalData(STORAGE_KEYS.ORDERS, orders);
    if (orders[idx].customerId && orderStatus) {
      await addNotificationService({
        userId: orders[idx].customerId,
        title: `Order ${orderStatus}`,
        message: `Your order ${orderId} is now ${orderStatus}.`,
        type: 'order',
        orderId,
      });
    }
  }
  return true;
};

export const assignDeliveryPartnerService = async (orderId, partner) => {
  const now = new Date().toISOString();
  const updates = {
    deliveryPartnerId: partner.uid || partner.id,
    deliveryPartnerName: partner.name,
    deliveryPartnerPhone: partner.phone,
    updatedAt: now,
    timelineNote: `Assigned delivery partner ${partner.name}`,
  };
  await updateOrderStatusService(orderId, null, null, updates);

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'deliveryAssignments', `${orderId}_${partner.uid || partner.id}`), {
        orderId,
        partnerId: partner.uid || partner.id,
        partnerName: partner.name,
        status: 'assigned',
        assignedAt: now,
      });
    } catch (e) {
      console.warn('Firestore deliveryAssignment error:', e);
    }
  }
  return true;
};

export const getPaymentsService = async () => {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDocs(collection(db, 'payments'));
      if (!snap.empty) {
        return snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      }
    } catch (e) {
      console.warn('Firestore payments fallback:', e);
    }
  }
  const stored = getLocalData(STORAGE_KEYS.PAYMENTS, []);
  if (stored.length > 0) return stored;
  // Derive initial payments from sample orders if empty
  return getLocalData(STORAGE_KEYS.ORDERS, INITIAL_SAMPLE_ORDERS).map((o) => ({
    id: o.razorpayOrderId || `PAY-${o.orderId}`,
    orderId: o.orderId || o.id,
    customerId: o.customerId,
    customerName: o.customerName,
    amount: o.totalAmount,
    currency: 'INR',
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    razorpayOrderId: o.razorpayOrderId,
    razorpayPaymentId: o.razorpayPaymentId,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  }));
};

// ----------------------------------------------------
// DELIVERY PARTNERS SERVICE
// ----------------------------------------------------
export const getDeliveryPartnersService = async () => {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDocs(collection(db, 'deliveryPartners'));
      if (!snap.empty) {
        return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
    } catch (e) {
      console.warn('Firestore partners fallback:', e);
    }
  }
  return getLocalData(STORAGE_KEYS.PARTNERS, INITIAL_DELIVERY_PARTNERS);
};

export const saveDeliveryPartnerService = async (partnerData) => {
  const id = partnerData.id || `partner-${Date.now()}`;
  const data = {
    ...partnerData,
    id,
    uid: partnerData.uid || id,
    active: partnerData.active !== undefined ? Boolean(partnerData.active) : true,
    available: partnerData.available !== undefined ? Boolean(partnerData.available) : true,
    totalDeliveries: Number(partnerData.totalDeliveries) || 0,
    rating: Number(partnerData.rating) || 5.0,
    createdAt: partnerData.createdAt || new Date().toISOString(),
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'deliveryPartners', id), data, { merge: true });
    } catch (e) {
      console.error('Firestore partner save failed:', e);
    }
  }

  const list = getLocalData(STORAGE_KEYS.PARTNERS, INITIAL_DELIVERY_PARTNERS);
  const idx = list.findIndex((p) => p.id === id);
  if (idx >= 0) list[idx] = { ...list[idx], ...data };
  else list.unshift(data);
  setLocalData(STORAGE_KEYS.PARTNERS, list);
  return data;
};

// ----------------------------------------------------
// NOTIFICATIONS SERVICE
// ----------------------------------------------------
export const getNotificationsService = async (userId) => {
  if (!userId) return [];
  if (isFirebaseConfigured && db) {
    try {
      const q = query(collection(db, 'notifications'), where('userId', '==', userId));
      const snap = await getDocs(q);
      return snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } catch (e) {
      console.warn('Firestore notifications fallback:', e);
    }
  }
  return getLocalData(STORAGE_KEYS.NOTIFICATIONS, [])
    .filter((n) => n.userId === userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
};

export const addNotificationService = async (notif) => {
  const id = `notif-${Date.now()}`;
  const data = {
    ...notif,
    id,
    read: false,
    createdAt: new Date().toISOString(),
  };

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'notifications', id), data);
    } catch {
      // ignore if user isn't signed in to Firebase
    }
  }

  const list = getLocalData(STORAGE_KEYS.NOTIFICATIONS, []);
  list.unshift(data);
  setLocalData(STORAGE_KEYS.NOTIFICATIONS, list.slice(0, 100));
  return data;
};

export const markNotificationReadService = async (notifId) => {
  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'notifications', notifId), { read: true });
    } catch {
      // ignore
    }
  }
  const list = getLocalData(STORAGE_KEYS.NOTIFICATIONS, []);
  const idx = list.findIndex((n) => n.id === notifId);
  if (idx >= 0) {
    list[idx].read = true;
    setLocalData(STORAGE_KEYS.NOTIFICATIONS, list);
  }
};

// ----------------------------------------------------
// NEWSLETTER SUBSCRIBERS
// ----------------------------------------------------
export const subscribeNewsletterService = async (email) => {
  const normalized = email.trim().toLowerCase();
  const payload = { email: normalized, createdAt: new Date().toISOString() };
  if (isFirebaseConfigured && db) {
    try {
      await addDoc(collection(db, 'subscribers'), payload);
    } catch (e) {
      console.warn('Firestore subscriber fallback:', e);
    }
  }
  const list = getLocalData(STORAGE_KEYS.SUBSCRIBERS, []);
  if (!list.some((s) => s.email === normalized)) {
    list.push(payload);
    setLocalData(STORAGE_KEYS.SUBSCRIBERS, list);
  }
  return true;
};

// ----------------------------------------------------
// STORE SETTINGS SERVICE
// ----------------------------------------------------
export const getSettingsService = async () => {
  if (isFirebaseConfigured && db) {
    try {
      const storeDoc = await getDoc(doc(db, 'storeSettings', 'store'));
      if (storeDoc.exists()) return normalizeSettings(storeDoc.data());
      const legacyDoc = await getDoc(doc(db, 'settings', 'store'));
      if (legacyDoc.exists()) return normalizeSettings(legacyDoc.data());
    } catch (e) {
      console.warn('Firestore settings fallback:', e);
    }
  }
  const settings = normalizeSettings(getLocalData(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS));
  setLocalData(STORAGE_KEYS.SETTINGS, settings);
  return settings;
};

export const saveSettingsService = async (settingsData) => {
  const normalized = normalizeSettings(settingsData);
  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'storeSettings', 'store'), normalized, { merge: true });
      await setDoc(doc(db, 'settings', 'store'), normalized, { merge: true });
    } catch (e) {
      console.error('Firestore settings save failed:', e);
    }
  }
  setLocalData(STORAGE_KEYS.SETTINGS, normalized);
  return normalized;
};
