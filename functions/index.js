const crypto = require('crypto');
const admin = require('firebase-admin');
const Razorpay = require('razorpay');
const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { setGlobalOptions } = require('firebase-functions/v2');

admin.initializeApp();
const db = admin.firestore();

setGlobalOptions({ region: 'asia-south1', maxInstances: 10 });

const MINIMUM_ORDER_AMOUNT = 200;

const ALLOWED_TRANSITIONS = {
  Pending: ['Payment Processing', 'Confirmed', 'Accepted', 'Cancelled'],
  'Payment Processing': ['Confirmed', 'Cancelled'],
  Confirmed: ['Accepted', 'Preparing', 'Cancelled', 'Refund Initiated'],
  Accepted: ['Preparing', 'Packed', 'Cancelled', 'Refund Initiated'],
  Preparing: ['Packed', 'Out for Delivery', 'Cancelled'],
  Packed: ['Out for Delivery', 'Cancelled'],
  'Out for Delivery': ['Delivered', 'Cancelled'],
  Delivered: ['Refund Initiated'],
  Cancelled: ['Refund Initiated', 'Refunded'],
  'Refund Initiated': ['Refunded'],
  Refunded: [],
};

function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new HttpsError(
      'failed-precondition',
      'Razorpay server credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured.'
    );
  }
  return {
    client: new Razorpay({ key_id: keyId, key_secret: keySecret }),
    keyId,
    keySecret,
  };
}

async function computeServerTotals(items, couponCode, uid) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new HttpsError('invalid-argument', 'Cart cannot be empty.');
  }

  let subtotal = 0;
  const validatedItems = [];

  for (const item of items) {
    const productId = item.productId || item.id;
    const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));
    const prodSnap = await db.collection('products').doc(productId).get();
    if (!prodSnap.exists) {
      throw new HttpsError('not-found', `Product not found: ${item.name || productId}`);
    }
    const prod = prodSnap.data();
    if (!prod.active) {
      throw new HttpsError('failed-precondition', `Product is currently unavailable: ${prod.name}`);
    }
    if ((prod.stock || 0) < quantity) {
      throw new HttpsError(
        'failed-precondition',
        `Insufficient stock for ${prod.name}. Available: ${prod.stock || 0}`
      );
    }

    // Determine unit price from variant if matched, else product price
    let unitPrice = Number(prod.price);
    let unitLabel = prod.unit || 'Kg';
    if (item.unit && Array.isArray(prod.variants)) {
      const matched = prod.variants.find((v) => v.unit === item.unit);
      if (matched) {
        unitPrice = Number(matched.price);
        unitLabel = matched.unit;
      }
    }

    subtotal += unitPrice * quantity;
    validatedItems.push({
      id: prodSnap.id,
      productId: prodSnap.id,
      name: prod.name,
      price: unitPrice,
      originalPrice: Number(prod.originalPrice || unitPrice),
      unit: unitLabel,
      weight: prod.weight || unitLabel,
      imageUrl: prod.imageUrl || '',
      category: prod.category || '',
      quantity,
    });
  }

  const settingsSnap = await db.collection('storeSettings').doc('store').get();
  const storeSettings = settingsSnap.exists ? settingsSnap.data() : {};
  const minOrder = Number(storeSettings.minimumOrder || MINIMUM_ORDER_AMOUNT);

  if (subtotal < minOrder) {
    throw new HttpsError(
      'failed-precondition',
      `Minimum order value is ₹${minOrder}. Current subtotal is ₹${subtotal}.`
    );
  }

  // Coupon validation
  let discountAmount = 0;
  let appliedCoupon = null;

  if (couponCode) {
    const normalizedCode = String(couponCode).trim().toUpperCase();
    const couponQuery = await db
      .collection('coupons')
      .where('code', '==', normalizedCode)
      .limit(1)
      .get();

    if (couponQuery.empty) {
      throw new HttpsError('invalid-argument', 'Invalid coupon code.');
    }

    const couponDoc = couponQuery.docs[0];
    const coupon = couponDoc.data();

    if (!coupon.active) {
      throw new HttpsError('failed-precondition', 'This coupon is no longer active.');
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      throw new HttpsError('failed-precondition', 'This coupon has expired.');
    }
    if (coupon.usageLimit && (coupon.usedCount || 0) >= coupon.usageLimit) {
      throw new HttpsError('failed-precondition', 'Coupon usage limit reached.');
    }
    if (subtotal < (coupon.minCartValue || 0)) {
      throw new HttpsError(
        'failed-precondition',
        `Minimum cart value of ₹${coupon.minCartValue} required for this coupon.`
      );
    }

    if (coupon.firstOrderOnly && uid) {
      const priorOrders = await db
        .collection('orders')
        .where('customerId', '==', uid)
        .limit(1)
        .get();
      if (!priorOrders.empty) {
        throw new HttpsError('failed-precondition', 'Coupon is valid only on your first order.');
      }
    }

    if (coupon.type === 'percentage') {
      discountAmount = Math.round((subtotal * Number(coupon.value)) / 100);
      if (coupon.maxDiscount && discountAmount > Number(coupon.maxDiscount)) {
        discountAmount = Number(coupon.maxDiscount);
      }
    } else {
      discountAmount = Math.min(subtotal, Number(coupon.value));
    }

    appliedCoupon = {
      id: couponDoc.id,
      code: normalizedCode,
    };
  }

  const freeMin = Number(storeSettings.freeDeliveryMinAmount ?? 300);
  const baseDeliveryCharge = Number(storeSettings.deliveryCharge ?? 25);
  const netAfterDiscount = Math.max(0, subtotal - discountAmount);
  const deliveryCharge = netAfterDiscount >= freeMin ? 0 : baseDeliveryCharge;
  const totalAmount = netAfterDiscount + deliveryCharge;

  return {
    validatedItems,
    subtotal,
    discountAmount,
    appliedCoupon,
    deliveryCharge,
    totalAmount,
  };
}

async function sendNotification(userId, payload) {
  const now = new Date().toISOString();
  await db.collection('notifications').add({
    userId,
    title: payload.title,
    message: payload.message,
    type: payload.type || 'order',
    orderId: payload.orderId || null,
    read: false,
    createdAt: now,
  });

  // Attempt FCM push if tokens exist
  try {
    const userSnap = await db.collection('users').doc(userId).get();
    const tokens = userSnap.exists ? userSnap.data().fcmTokens || [] : [];
    if (tokens.length > 0) {
      await admin.messaging().sendEachForMulticast({
        tokens,
        notification: {
          title: payload.title,
          body: payload.message,
        },
        data: {
          orderId: payload.orderId || '',
          url: payload.orderId ? `/track/${payload.orderId}` : '/orders',
        },
      });
    }
  } catch (err) {
    console.warn('FCM send warning:', err.message);
  }
}

// ---------------------------------------------------------------------------
// 1. CREATE RAZORPAY ORDER (SERVER-SIDE)
// ---------------------------------------------------------------------------
exports.createRazorpayOrder = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please sign in before checking out.');
  }

  const uid = request.auth.uid;
  const { items, couponCode, deliveryAddress, notes } = request.data || {};
  if (!deliveryAddress || !deliveryAddress.fullName || !deliveryAddress.phone) {
    throw new HttpsError('invalid-argument', 'Complete delivery address is required.');
  }

  const totals = await computeServerTotals(items, couponCode, uid);
  const { client, keyId } = getRazorpayClient();

  const orderId = `ORD-${Date.now().toString().slice(-6)}`;
  const amountPaise = Math.round(totals.totalAmount * 100);

  const rzpOrder = await client.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: orderId,
    notes: {
      orderId,
      customerId: uid,
      couponCode: totals.appliedCoupon?.code || '',
    },
  });

  const now = new Date().toISOString();
  const orderDoc = {
    id: orderId,
    orderId,
    customerId: uid,
    customerName: deliveryAddress.fullName,
    phone: deliveryAddress.phone,
    email: deliveryAddress.email || request.auth.token?.email || '',
    items: totals.validatedItems,
    subtotal: totals.subtotal,
    discountAmount: totals.discountAmount,
    couponCode: totals.appliedCoupon?.code || null,
    couponId: totals.appliedCoupon?.id || null,
    deliveryCharge: totals.deliveryCharge,
    totalAmount: totals.totalAmount,
    paymentMethod: 'RAZORPAY',
    paymentStatus: 'Pending',
    razorpayOrderId: rzpOrder.id,
    orderStatus: 'Payment Processing',
    deliveryAddress,
    notes: notes || deliveryAddress.notes || '',
    timeline: [
      {
        status: 'Payment Processing',
        timestamp: now,
        note: 'Razorpay payment initiated',
        actor: 'customer',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  await db.collection('orders').doc(orderId).set(orderDoc);
  await db.collection('payments').doc(rzpOrder.id).set({
    id: rzpOrder.id,
    orderId,
    customerId: uid,
    customerName: deliveryAddress.fullName,
    amount: totals.totalAmount,
    currency: 'INR',
    paymentMethod: 'RAZORPAY',
    paymentStatus: 'Pending',
    razorpayOrderId: rzpOrder.id,
    createdAt: now,
    updatedAt: now,
  });

  return {
    orderId,
    razorpayOrderId: rzpOrder.id,
    amount: amountPaise,
    currency: 'INR',
    keyId,
  };
});

// ---------------------------------------------------------------------------
// 2. VERIFY RAZORPAY PAYMENT & DEDUCT STOCK ATOMICALLY
// ---------------------------------------------------------------------------
exports.verifyRazorpayPayment = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const {
    orderId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    paymentMethodDetail,
  } = request.data || {};

  if (!orderId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new HttpsError('invalid-argument', 'Missing Razorpay verification fields.');
  }

  const { client, keySecret } = getRazorpayClient();

  // Cryptographic signature verification
  const expectedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expectedSignature !== razorpay_signature) {
    await db.collection('orders').doc(orderId).update({
      paymentStatus: 'Failed',
      updatedAt: new Date().toISOString(),
    });
    throw new HttpsError('permission-denied', 'Invalid Razorpay payment signature.');
  }

  // Server-to-server verification with Razorpay API
  const paymentDetails = await client.payments.fetch(razorpay_payment_id);
  if (!['captured', 'authorized'].includes(paymentDetails.status)) {
    throw new HttpsError(
      'failed-precondition',
      `Payment is not captured. Current status: ${paymentDetails.status}`
    );
  }

  const now = new Date().toISOString();
  const orderRef = db.collection('orders').doc(orderId);

  const finalizedOrder = await db.runTransaction(async (tx) => {
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists) {
      throw new HttpsError('not-found', 'Order does not exist.');
    }
    const orderData = orderSnap.data();

    // Prevent duplicate processing
    if (orderData.paymentStatus === 'Paid') {
      return orderData;
    }

    // Verify & deduct stock atomically
    for (const item of orderData.items || []) {
      const prodRef = db.collection('products').doc(item.productId || item.id);
      const prodSnap = await tx.get(prodRef);
      if (!prodSnap.exists) {
        throw new HttpsError('not-found', `Product unavailable: ${item.name}`);
      }
      const currentStock = Number(prodSnap.data().stock || 0);
      if (currentStock < item.quantity) {
        throw new HttpsError('failed-precondition', `Insufficient stock for ${item.name}`);
      }
      tx.update(prodRef, {
        stock: currentStock - item.quantity,
        updatedAt: now,
      });
    }

    // Increment coupon usage if applied
    if (orderData.couponId) {
      const couponRef = db.collection('coupons').doc(orderData.couponId);
      const couponSnap = await tx.get(couponRef);
      if (couponSnap.exists) {
        tx.update(couponRef, {
          usedCount: (couponSnap.data().usedCount || 0) + 1,
        });
      }
    }

    const detectedMethod = (paymentDetails.method || paymentMethodDetail || 'RAZORPAY').toUpperCase();
    const timeline = Array.isArray(orderData.timeline) ? [...orderData.timeline] : [];
    timeline.push({
      status: 'Confirmed',
      timestamp: now,
      note: `Payment verified via ${detectedMethod} (${razorpay_payment_id})`,
      actor: 'system',
    });

    const updatedFields = {
      paymentStatus: 'Paid',
      paymentMethod: detectedMethod,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      transactionId: razorpay_payment_id,
      orderStatus: 'Confirmed',
      timeline,
      updatedAt: now,
    };

    tx.update(orderRef, updatedFields);
    tx.set(
      db.collection('payments').doc(razorpay_order_id),
      {
        paymentStatus: 'Paid',
        paymentMethod: detectedMethod,
        razorpayPaymentId: razorpay_payment_id,
        transactionId: razorpay_payment_id,
        updatedAt: now,
      },
      { merge: true }
    );
    tx.set(db.collection('transactions').doc(razorpay_payment_id), {
      id: razorpay_payment_id,
      orderId,
      customerId: orderData.customerId,
      amount: orderData.totalAmount,
      type: 'payment',
      method: detectedMethod,
      status: 'Paid',
      createdAt: now,
    });

    // Clear customer cart
    tx.delete(db.collection('carts').doc(orderData.customerId));

    return { ...orderData, ...updatedFields };
  });

  await sendNotification(finalizedOrder.customerId, {
    title: 'Order Confirmed & Paid!',
    message: `Your payment of ₹${finalizedOrder.totalAmount} for order ${orderId} was verified. Fresh fruits are being prepared!`,
    type: 'payment',
    orderId,
  });

  return { success: true, order: finalizedOrder };
});

// ---------------------------------------------------------------------------
// 3. RAZORPAY WEBHOOK HANDLER
// ---------------------------------------------------------------------------
exports.razorpayWebhook = onRequest(async (req, res) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = req.headers['x-razorpay-signature'];

  if (!webhookSecret || !signature) {
    return res.status(400).send('Webhook secret or signature missing');
  }

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(req.rawBody || JSON.stringify(req.body))
    .digest('hex');

  if (expectedSignature !== signature) {
    return res.status(401).send('Invalid webhook signature');
  }

  const event = req.body?.event;
  const paymentEntity = req.body?.payload?.payment?.entity;
  const refundEntity = req.body?.payload?.refund?.entity;
  const now = new Date().toISOString();

  if (event === 'payment.captured' && paymentEntity) {
    const rzpOrderId = paymentEntity.order_id;
    const paySnap = await db.collection('payments').doc(rzpOrderId).get();
    if (paySnap.exists) {
      const orderId = paySnap.data().orderId;
      await db.collection('payments').doc(rzpOrderId).update({
        paymentStatus: 'Paid',
        razorpayPaymentId: paymentEntity.id,
        transactionId: paymentEntity.id,
        updatedAt: now,
      });
      await db.collection('orders').doc(orderId).update({
        paymentStatus: 'Paid',
        razorpayPaymentId: paymentEntity.id,
        orderStatus: 'Confirmed',
        updatedAt: now,
      });
    }
  } else if (event === 'payment.failed' && paymentEntity) {
    const rzpOrderId = paymentEntity.order_id;
    const paySnap = await db.collection('payments').doc(rzpOrderId).get();
    if (paySnap.exists) {
      const { orderId, customerId } = paySnap.data();
      await db.collection('payments').doc(rzpOrderId).update({
        paymentStatus: 'Failed',
        errorDescription: paymentEntity.error_description || 'Payment failed',
        updatedAt: now,
      });
      await db.collection('orders').doc(orderId).update({
        paymentStatus: 'Failed',
        updatedAt: now,
      });
      await sendNotification(customerId, {
        title: 'Payment Failed',
        message: `Payment failed for order ${orderId}. You can retry payment anytime from My Orders.`,
        type: 'payment',
        orderId,
      });
    }
  } else if (event === 'refund.processed' && refundEntity) {
    const paymentId = refundEntity.payment_id;
    const orderQuery = await db
      .collection('orders')
      .where('razorpayPaymentId', '==', paymentId)
      .limit(1)
      .get();
    if (!orderQuery.empty) {
      const orderDoc = orderQuery.docs[0];
      await orderDoc.ref.update({
        paymentStatus: 'Refunded',
        orderStatus: 'Refunded',
        refundId: refundEntity.id,
        updatedAt: now,
      });
      await sendNotification(orderDoc.data().customerId, {
        title: 'Refund Processed',
        message: `Your refund for order ${orderDoc.id} has been processed.`,
        type: 'payment',
        orderId: orderDoc.id,
      });
    }
  }

  return res.status(200).json({ received: true });
});

// ---------------------------------------------------------------------------
// 4. CREATE CASH ON DELIVERY ORDER (SERVER-VALIDATED)
// ---------------------------------------------------------------------------
exports.createCodOrder = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please sign in before placing an order.');
  }

  const uid = request.auth.uid;
  const { items, couponCode, deliveryAddress, notes } = request.data || {};
  const totals = await computeServerTotals(items, couponCode, uid);

  const orderId = `ORD-${Date.now().toString().slice(-6)}`;
  const now = new Date().toISOString();

  const orderDoc = await db.runTransaction(async (tx) => {
    for (const item of totals.validatedItems) {
      const prodRef = db.collection('products').doc(item.productId);
      const prodSnap = await tx.get(prodRef);
      const currentStock = Number(prodSnap.data().stock || 0);
      if (currentStock < item.quantity) {
        throw new HttpsError('failed-precondition', `Insufficient stock for ${item.name}`);
      }
      tx.update(prodRef, {
        stock: currentStock - item.quantity,
        updatedAt: now,
      });
    }

    if (totals.appliedCoupon?.id) {
      const couponRef = db.collection('coupons').doc(totals.appliedCoupon.id);
      const couponSnap = await tx.get(couponRef);
      if (couponSnap.exists) {
        tx.update(couponRef, { usedCount: (couponSnap.data().usedCount || 0) + 1 });
      }
    }

    const newOrder = {
      id: orderId,
      orderId,
      customerId: uid,
      customerName: deliveryAddress.fullName,
      phone: deliveryAddress.phone,
      email: deliveryAddress.email || request.auth.token?.email || '',
      items: totals.validatedItems,
      subtotal: totals.subtotal,
      discountAmount: totals.discountAmount,
      couponCode: totals.appliedCoupon?.code || null,
      deliveryCharge: totals.deliveryCharge,
      totalAmount: totals.totalAmount,
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      orderStatus: 'Confirmed',
      deliveryAddress,
      notes: notes || deliveryAddress.notes || '',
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

    tx.set(db.collection('orders').doc(orderId), newOrder);
    tx.set(db.collection('payments').doc(`COD-${orderId}`), {
      id: `COD-${orderId}`,
      orderId,
      customerId: uid,
      customerName: deliveryAddress.fullName,
      amount: totals.totalAmount,
      currency: 'INR',
      paymentMethod: 'COD',
      paymentStatus: 'Pending',
      createdAt: now,
      updatedAt: now,
    });
    tx.delete(db.collection('carts').doc(uid));

    return newOrder;
  });

  await sendNotification(uid, {
    title: 'Order Confirmed (COD)',
    message: `Order ${orderId} for ₹${orderDoc.totalAmount} is confirmed. Pay cash on delivery.`,
    type: 'order',
    orderId,
  });

  return { success: true, order: orderDoc };
});

// ---------------------------------------------------------------------------
// 5. PROCESS REFUND (ADMIN ONLY)
// ---------------------------------------------------------------------------
exports.processAdminRefund = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  const callerSnap = await db.collection('users').doc(request.auth.uid).get();
  if (!callerSnap.exists || callerSnap.data().role !== 'admin') {
    throw new HttpsError('permission-denied', 'Admin permission required to issue refunds.');
  }

  const { orderId, amount } = request.data || {};
  const orderRef = db.collection('orders').doc(orderId);
  const orderSnap = await orderRef.get();
  if (!orderSnap.exists) {
    throw new HttpsError('not-found', 'Order not found.');
  }
  const orderData = orderSnap.data();

  if (!orderData.razorpayPaymentId || orderData.paymentStatus !== 'Paid') {
    throw new HttpsError('failed-precondition', 'Order has no captured online payment eligible for refund.');
  }

  const { client } = getRazorpayClient();
  const refundAmountRupees = Number(amount || orderData.totalAmount);
  const refund = await client.payments.refund(orderData.razorpayPaymentId, {
    amount: Math.round(refundAmountRupees * 100),
    notes: { orderId, initiatedBy: request.auth.uid },
  });

  const now = new Date().toISOString();
  const timeline = Array.isArray(orderData.timeline) ? [...orderData.timeline] : [];
  timeline.push({
    status: 'Refund Initiated',
    timestamp: now,
    note: `Refund ₹${refundAmountRupees} initiated (${refund.id})`,
    actor: 'admin',
  });

  await orderRef.update({
    orderStatus: 'Refund Initiated',
    paymentStatus: 'Refund Initiated',
    refundId: refund.id,
    refundAmount: refundAmountRupees,
    timeline,
    updatedAt: now,
  });

  await db.collection('transactions').doc(refund.id).set({
    id: refund.id,
    orderId,
    customerId: orderData.customerId,
    amount: refundAmountRupees,
    type: 'refund',
    method: orderData.paymentMethod,
    status: 'Refund Initiated',
    createdAt: now,
  });

  await sendNotification(orderData.customerId, {
    title: 'Refund Initiated',
    message: `A refund of ₹${refundAmountRupees} has been initiated for order ${orderId}.`,
    type: 'payment',
    orderId,
  });

  return { success: true, refundId: refund.id };
});

// ---------------------------------------------------------------------------
// 6. UPDATE ORDER LIFECYCLE STATUS
// ---------------------------------------------------------------------------
exports.updateOrderLifecycleStatus = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const callerSnap = await db.collection('users').doc(request.auth.uid).get();
  const role = callerSnap.exists ? callerSnap.data().role : 'customer';

  const { orderId, nextStatus, note } = request.data || {};
  const orderRef = db.collection('orders').doc(orderId);
  const orderSnap = await orderRef.get();
  if (!orderSnap.exists) {
    throw new HttpsError('not-found', 'Order not found.');
  }

  const orderData = orderSnap.data();
  const isAuthorized =
    role === 'admin' ||
    (role === 'delivery' && orderData.deliveryPartnerId === request.auth.uid) ||
    (orderData.customerId === request.auth.uid && nextStatus === 'Cancelled');

  if (!isAuthorized) {
    throw new HttpsError('permission-denied', 'Not authorized to update this order.');
  }

  const allowed = ALLOWED_TRANSITIONS[orderData.orderStatus] || [];
  if (orderData.orderStatus !== nextStatus && !allowed.includes(nextStatus)) {
    throw new HttpsError(
      'failed-precondition',
      `Invalid status transition from ${orderData.orderStatus} to ${nextStatus}.`
    );
  }

  const now = new Date().toISOString();
  const timeline = Array.isArray(orderData.timeline) ? [...orderData.timeline] : [];
  timeline.push({
    status: nextStatus,
    timestamp: now,
    note: note || `Order status updated to ${nextStatus}`,
    actor: role,
  });

  const updates = {
    orderStatus: nextStatus,
    timeline,
    updatedAt: now,
  };

  if (nextStatus === 'Delivered' && orderData.paymentMethod === 'COD') {
    updates.paymentStatus = 'Paid';
  }

  await orderRef.update(updates);

  if (nextStatus === 'Delivered' || nextStatus === 'Cancelled') {
    await db
      .collection('liveLocations')
      .doc(orderId)
      .set({ active: false, updatedAt: now }, { merge: true });
  }

  await sendNotification(orderData.customerId, {
    title: `Order ${nextStatus}`,
    message: `Order ${orderId} is now ${nextStatus}.`,
    type: 'order',
    orderId,
  });

  return { success: true };
});
