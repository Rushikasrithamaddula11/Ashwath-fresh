import { httpsCallable } from 'firebase/functions';
import { functions, isFirebaseConfigured } from '../firebase/config';
import { createLocalFallbackCodOrder, updateOrderStatusService } from '../firebase/storeService';
import { Address, CartItem, Order } from '../types/ecommerce';

let rzpScriptPromise: Promise<boolean> | null = null;

export const getRazorpayKeyId = () => import.meta.env.VITE_RAZORPAY_KEY_ID || '';

export const isRazorpayConfigured = () => {
  const key = getRazorpayKeyId();
  return Boolean(key && key !== 'YOUR_RAZORPAY_KEY_ID');
};

export const loadRazorpayScript = (): Promise<boolean> => {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if ((window as any).Razorpay) return Promise.resolve(true);
  if (rzpScriptPromise) return rzpScriptPromise;

  rzpScriptPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => {
      rzpScriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return rzpScriptPromise;
};

export interface CheckoutPayload {
  items: CartItem[];
  couponCode?: string | null;
  deliveryAddress: Address;
  notes?: string;
  customerId: string;
  customerName: string;
  phone: string;
  email?: string;
  subtotal: number;
  discountAmount: number;
  deliveryCharge: number;
  totalAmount: number;
}

/**
 * Places a Cash on Delivery order.
 * Uses Firebase Cloud Function (`createCodOrder`) when deployed, with Firestore transaction fallback.
 */
export const placeCodOrder = async (payload: CheckoutPayload): Promise<Order> => {
  if (payload.subtotal < 200) {
    throw new Error('Minimum order value is ₹200.');
  }

  if (isFirebaseConfigured && functions) {
    try {
      const callable = httpsCallable(functions, 'createCodOrder');
      const res: any = await callable({
        items: payload.items,
        couponCode: payload.couponCode || null,
        deliveryAddress: payload.deliveryAddress,
        notes: payload.notes || '',
      });
      if (res.data?.order) return res.data.order;
    } catch (err: any) {
      // If Cloud Functions aren't deployed yet in project, fall back to direct Firestore transaction for COD
      const msg = err?.message || '';
      if (!msg.includes('not-found') && !msg.includes('internal') && !msg.includes('Failed to fetch') && err?.code !== 'functions/not-found') {
        throw err;
      }
      console.warn('Cloud Function createCodOrder unreachable; executing Firestore transaction fallback.');
    }
  }

  return (await createLocalFallbackCodOrder(payload)) as Order;
};

/**
 * Initiates a real Razorpay online checkout via backend Cloud Function (`createRazorpayOrder`)
 * and verifies signature + payment status via `verifyRazorpayPayment`.
 * Never trusts frontend payment responses without backend verification.
 */
export const initiateRazorpayPayment = async (
  payload: CheckoutPayload,
  onSuccess: (order: Order) => void,
  onFailure: (errInfo: { message: string; orderId?: string; retryable?: boolean }) => void
) => {
  if (payload.subtotal < 200) {
    onFailure({ message: 'Minimum order value is ₹200.', retryable: false });
    return;
  }

  if (!isFirebaseConfigured || !functions) {
    onFailure({
      message:
        'Online payments require Firebase Cloud Functions + Razorpay credentials (VITE_RAZORPAY_KEY_ID and server RAZORPAY_KEY_SECRET). Please configure them or use Cash on Delivery.',
      retryable: true,
    });
    return;
  }

  const scriptLoaded = await loadRazorpayScript();
  if (!scriptLoaded || !(window as any).Razorpay) {
    onFailure({
      message: 'Failed to load Razorpay Checkout SDK. Check your internet connection and retry.',
      retryable: true,
    });
    return;
  }

  try {
    const createOrderFn = httpsCallable(functions, 'createRazorpayOrder');
    const createRes: any = await createOrderFn({
      items: payload.items,
      couponCode: payload.couponCode || null,
      deliveryAddress: payload.deliveryAddress,
      notes: payload.notes || '',
    });

    const { orderId, razorpayOrderId, amount, currency, keyId } = createRes.data || {};
    const activeKeyId = keyId || getRazorpayKeyId();

    if (!activeKeyId || !razorpayOrderId) {
      throw new Error('Backend failed to initialize Razorpay order.');
    }

    const rzpOptions = {
      key: activeKeyId,
      amount,
      currency: currency || 'INR',
      name: 'ASHWATH Fresh',
      description: `Fresh Fruits Order #${orderId}`,
      image: '/logo.svg',
      order_id: razorpayOrderId,
      prefill: {
        name: payload.customerName,
        email: payload.email || '',
        contact: payload.phone,
      },
      notes: {
        orderId,
      },
      theme: {
        color: '#047857',
      },
      handler: async (response: any) => {
        try {
          const verifyFn = httpsCallable(functions, 'verifyRazorpayPayment');
          const verifyRes: any = await verifyFn({
            orderId,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          if (verifyRes.data?.success && verifyRes.data?.order) {
            onSuccess(verifyRes.data.order);
          } else {
            onFailure({
              message: 'Payment signature could not be verified on server.',
              orderId,
              retryable: true,
            });
          }
        } catch (verifyErr: any) {
          onFailure({
            message: verifyErr?.message || 'Server payment verification failed.',
            orderId,
            retryable: true,
          });
        }
      },
      modal: {
        ondismiss: () => {
          onFailure({
            message: 'Payment was cancelled before completion. You can retry payment or switch to Cash on Delivery.',
            orderId,
            retryable: true,
          });
        },
      },
    };

    const rzpInstance = new (window as any).Razorpay(rzpOptions);
    rzpInstance.on('payment.failed', (failResp: any) => {
      onFailure({
        message:
          failResp?.error?.description ||
          'Transaction failed at the payment gateway. Please try another method or retry.',
        orderId,
        retryable: true,
      });
    });

    rzpInstance.open();
  } catch (err: any) {
    onFailure({
      message:
        err?.message ||
        'Unable to reach payment backend. Ensure Firebase Cloud Functions and Razorpay credentials are configured.',
      retryable: true,
    });
  }
};

export const processAdminOrderRefund = async (orderId: string, amount?: number) => {
  if (isFirebaseConfigured && functions) {
    try {
      const fn = httpsCallable(functions, 'processAdminRefund');
      const res: any = await fn({ orderId, amount });
      return res.data;
    } catch (err: any) {
      if (err?.code !== 'functions/not-found') {
        throw err;
      }
    }
  }
  await updateOrderStatusService(orderId, 'Refund Initiated', 'Refund Initiated', {
    timelineNote: 'Refund initiated by admin',
  });
  return { success: true };
};
