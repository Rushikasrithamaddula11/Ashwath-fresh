import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { useData } from './DataContext';
import { getUserCartService, saveUserCartService } from '../firebase/storeService';

const CartContext = createContext();

const CART_STORAGE_KEY = 'ashwath_cart_items_v2';
const COUPON_STORAGE_KEY = 'ashwath_applied_coupon_v2';

export const MINIMUM_ORDER_VALUE = 200;

export const CartProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const { coupons, orders, settings } = useData();

  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [appliedCoupon, setAppliedCoupon] = useState(() => {
    try {
      const saved = localStorage.getItem(COUPON_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Sync cart from Firestore on customer login
  useEffect(() => {
    let active = true;
    if (currentUser?.uid) {
      getUserCartService(currentUser.uid).then((remoteItems) => {
        if (!active || !Array.isArray(remoteItems) || remoteItems.length === 0) return;
        setCartItems((localItems) => {
          if (localItems.length === 0) return remoteItems;
          const merged = [...localItems];
          for (const rItem of remoteItems) {
            const key = `${rItem.productId || rItem.id}_${rItem.unit}`;
            const exists = merged.findIndex(
              (l) => `${l.productId || l.id}_${l.unit}` === key
            );
            if (exists === -1) merged.push(rItem);
          }
          return merged;
        });
      });
    }
    return () => {
      active = false;
    };
  }, [currentUser?.uid]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
      if (currentUser?.uid) {
        saveUserCartService(currentUser.uid, cartItems);
      }
    } catch (e) {
      console.error('Error persisting cart:', e);
    }
  }, [cartItems, currentUser?.uid]);

  useEffect(() => {
    try {
      if (appliedCoupon) {
        localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(appliedCoupon));
      } else {
        localStorage.removeItem(COUPON_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, [appliedCoupon]);

  const getCartKey = (productId, unit) => `${productId}__${unit || 'Kg'}`;

  const addToCart = (product, quantity = 1, selectedVariant = null) => {
    const unit = selectedVariant?.unit || product.unit || 'Kg';
    const price = Number(selectedVariant?.price ?? product.price);
    const originalPrice = Number(selectedVariant?.originalPrice ?? product.originalPrice ?? price);
    const weight = selectedVariant?.weight || product.weight || unit;
    const cartKey = getCartKey(product.id, unit);

    setCartItems((prevItems) => {
      const existingIndex = prevItems.findIndex(
        (item) => (item.cartKey || getCartKey(item.productId || item.id, item.unit)) === cartKey
      );
      if (existingIndex > -1) {
        const updated = [...prevItems];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantity,
        };
        return updated;
      }
      return [
        ...prevItems,
        {
          id: product.id,
          productId: product.id,
          cartKey,
          slug: product.slug || product.id,
          name: product.name,
          price,
          originalPrice,
          unit,
          weight,
          imageUrl: product.imageUrl || product.images?.[0] || '',
          category: product.category,
          quantity: Math.max(1, quantity),
        },
      ];
    });
  };

  const updateQuantity = (cartKeyOrProductId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(cartKeyOrProductId);
      return;
    }
    setCartItems((prevItems) =>
      prevItems.map((item) => {
        const key = item.cartKey || getCartKey(item.productId || item.id, item.unit);
        if (key === cartKeyOrProductId || item.id === cartKeyOrProductId) {
          return { ...item, quantity: newQuantity };
        }
        return item;
      })
    );
  };

  const removeFromCart = (cartKeyOrProductId) => {
    setCartItems((prevItems) =>
      prevItems.filter((item) => {
        const key = item.cartKey || getCartKey(item.productId || item.id, item.unit);
        return key !== cartKeyOrProductId && item.id !== cartKeyOrProductId;
      })
    );
  };

  const clearCart = () => {
    setCartItems([]);
    setAppliedCoupon(null);
  };

  const totalItemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const mrpTotal = cartItems.reduce(
    (sum, item) => sum + (item.originalPrice || item.price) * item.quantity,
    0
  );
  const productDiscountSavings = Math.max(0, mrpTotal - subtotal);

  // Coupon validation & discount calculation
  const validateAndApplyCoupon = (rawCode) => {
    const code = (rawCode || '').trim().toUpperCase();
    if (!code) throw new Error('Enter a coupon code.');

    const coupon = (coupons || []).find((c) => c.code?.toUpperCase() === code);
    if (!coupon) throw new Error('Invalid coupon code.');
    if (!coupon.active) throw new Error('This coupon is currently inactive.');
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      throw new Error('This coupon has expired.');
    }
    if (coupon.usageLimit && (coupon.usedCount || 0) >= coupon.usageLimit) {
      throw new Error('Coupon usage limit has been reached.');
    }
    if (subtotal < (coupon.minCartValue || 0)) {
      throw new Error(`Add ₹${coupon.minCartValue - subtotal} more to apply ${code}.`);
    }
    if (coupon.firstOrderOnly && currentUser?.uid) {
      const hasPrior = (orders || []).some((o) => o.customerId === currentUser.uid);
      if (hasPrior) {
        throw new Error(`${code} is valid only on your first order.`);
      }
    }
    if (coupon.applicableCategories?.length > 0) {
      const hasMatch = cartItems.some((item) =>
        coupon.applicableCategories.includes(item.category)
      );
      if (!hasMatch) {
        throw new Error(`Coupon ${code} applies only to ${coupon.applicableCategories.join(', ')}.`);
      }
    }

    setAppliedCoupon(coupon);
    return coupon;
  };

  const removeCoupon = () => setAppliedCoupon(null);

  // Recalculate coupon discount dynamically when cart changes
  let couponDiscount = 0;
  if (appliedCoupon && subtotal >= (appliedCoupon.minCartValue || 0)) {
    if (appliedCoupon.type === 'percentage') {
      couponDiscount = Math.round((subtotal * Number(appliedCoupon.value)) / 100);
      if (appliedCoupon.maxDiscount && couponDiscount > Number(appliedCoupon.maxDiscount)) {
        couponDiscount = Number(appliedCoupon.maxDiscount);
      }
    } else {
      couponDiscount = Math.min(subtotal, Number(appliedCoupon.value));
    }
  }

  const netSubtotal = Math.max(0, subtotal - couponDiscount);
  const freeMin = Number(settings?.freeDeliveryMinAmount ?? 300);
  const baseDelivery = Number(settings?.deliveryCharge ?? 25);
  const deliveryCharge = subtotal > 0 && netSubtotal < freeMin ? baseDelivery : 0;
  const totalAmount = netSubtotal + deliveryCharge;

  const minOrderLimit = Number(settings?.minimumOrder || MINIMUM_ORDER_VALUE);
  const meetsMinimumOrder = subtotal >= minOrderLimit;
  const amountNeededForMinimum = Math.max(0, minOrderLimit - subtotal);

  const getProductQuantityInCart = (productId, unit = null) => {
    return cartItems
      .filter((item) => (item.productId || item.id) === productId && (!unit || item.unit === unit))
      .reduce((sum, item) => sum + item.quantity, 0);
  };

  const value = {
    cartItems,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    totalItemCount,
    subtotal,
    mrpTotal,
    productDiscountSavings,
    appliedCoupon,
    couponDiscount,
    validateAndApplyCoupon,
    removeCoupon,
    deliveryCharge,
    freeDeliveryThreshold: freeMin,
    totalAmount,
    minimumOrderValue: minOrderLimit,
    meetsMinimumOrder,
    amountNeededForMinimum,
    getProductQuantityInCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = () => useContext(CartContext);
