import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Lock,
  CreditCard,
  Smartphone,
  Banknote,
  MapPin,
  Plus,
  LocateFixed,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { addressSchema } from '../../utils/validation';
import { formatCurrency } from '../../utils/formatters';
import {
  initiateRazorpayPayment,
  placeCodOrder,
  isRazorpayConfigured,
} from '../../services/paymentService';

export const CheckoutPage = () => {
  const {
    cartItems,
    subtotal,
    appliedCoupon,
    couponDiscount,
    deliveryCharge,
    totalAmount,
    meetsMinimumOrder,
    minimumOrderValue,
    clearCart,
  } = useCart();
  const { currentUser, addresses, addAddress } = useAuth();
  const { refreshData } = useData();
  const toast = useToast();
  const navigate = useNavigate();

  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0] || null;
  const [selectedAddressId, setSelectedAddressId] = useState(defaultAddr?.id || 'new');
  const [paymentMode, setPaymentMode] = useState('RAZORPAY'); // 'RAZORPAY' | 'COD'
  const [saveToBook, setSaveToBook] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [locating, setLocating] = useState(false);

  const [formData, setFormData] = useState({
    label: 'Home',
    fullName: defaultAddr?.fullName || currentUser?.name || currentUser?.displayName || '',
    phone: defaultAddr?.phone || currentUser?.phone || '',
    email: defaultAddr?.email || currentUser?.email || '',
    houseNo: defaultAddr?.houseNo || '',
    street: defaultAddr?.street || '',
    area: defaultAddr?.area || 'Durga Nagar, Bairamalguda',
    city: defaultAddr?.city || 'Hyderabad',
    state: defaultAddr?.state || 'Telangana',
    pincode: defaultAddr?.pincode || '500079',
    notes: '',
    lat: defaultAddr?.lat || undefined,
    lng: defaultAddr?.lng || undefined,
  });

  useEffect(() => {
    if (selectedAddressId && selectedAddressId !== 'new') {
      const found = addresses.find((a) => a.id === selectedAddressId);
      if (found) {
        setFormData((prev) => ({
          ...prev,
          ...found,
          notes: prev.notes,
        }));
      }
    }
  }, [selectedAddressId, addresses]);

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-6 pb-24">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-slate-900">Sign In Required for Checkout</h2>
          <p className="text-xs text-slate-600">
            Browse freely anytime — sign in via Email or Phone OTP to place your order and track live delivery.
          </p>
        </div>
        <Link
          to="/login"
          state={{ from: '/checkout' }}
          className="inline-block bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-7 py-3.5 rounded-2xl shadow-md"
        >
          Login / Sign Up to Continue
        </Link>
      </div>
    );
  }

  if (cartItems.length === 0 || !meetsMinimumOrder) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-6 pb-24">
        <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-slate-900">Minimum Order ₹{minimumOrderValue} Required</h2>
          <p className="text-xs text-slate-600">
            Your current subtotal is <strong>₹{subtotal}</strong>. Please add at least{' '}
            <strong>₹{Math.max(0, minimumOrderValue - subtotal)}</strong> more to place an order.
          </p>
        </div>
        <Link
          to="/cart"
          className="inline-block bg-emerald-600 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-md"
        >
          Return to Cart
        </Link>
      </div>
    );
  }

  const handleCaptureGpsPin = () => {
    if (!('geolocation' in navigator)) {
      toast?.error('Geolocation is not supported on this device.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setFormData((prev) => ({
          ...prev,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        }));
        setLocating(false);
        toast?.success('Delivery GPS pin captured for accurate live tracking!');
      },
      () => {
        setLocating(false);
        toast?.warning('Could not detect GPS location. Check browser location permissions.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (subtotal < minimumOrderValue) {
      setErrorMsg(`Minimum order value is ₹${minimumOrderValue}.`);
      return;
    }

    const parsed = addressSchema.safeParse(formData);
    if (!parsed.success) {
      setErrorMsg(parsed.error.errors[0]?.message || 'Please check address fields.');
      return;
    }

    const validatedAddress = {
      id: selectedAddressId !== 'new' ? selectedAddressId : `addr-${Date.now()}`,
      ...parsed.data,
      lat: formData.lat,
      lng: formData.lng,
    };

    if (selectedAddressId === 'new' && saveToBook) {
      await addAddress(validatedAddress);
    }

    const checkoutPayload = {
      items: cartItems,
      couponCode: appliedCoupon?.code || null,
      deliveryAddress: validatedAddress,
      notes: parsed.data.notes || '',
      customerId: currentUser.uid,
      customerName: parsed.data.fullName,
      phone: parsed.data.phone,
      email: parsed.data.email || currentUser.email || '',
      subtotal,
      discountAmount: couponDiscount,
      deliveryCharge,
      totalAmount,
    };

    setLoading(true);

    if (paymentMode === 'COD') {
      try {
        const order = await placeCodOrder(checkoutPayload);
        await refreshData();
        try {
          confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
        } catch {
          // ignore
        }
        clearCart();
        navigate('/payment/success', { state: { order } });
      } catch (err) {
        setErrorMsg(err?.message || 'Failed to place COD order.');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Online Payment via Razorpay
    await initiateRazorpayPayment(
      checkoutPayload,
      async (verifiedOrder) => {
        setLoading(false);
        await refreshData();
        try {
          confetti({ particleCount: 110, spread: 80, origin: { y: 0.6 } });
        } catch {
          // ignore
        }
        clearCart();
        navigate('/payment/success', { state: { order: verifiedOrder } });
      },
      (failInfo) => {
        setLoading(false);
        navigate('/payment/failed', {
          state: {
            message: failInfo.message,
            orderId: failInfo.orderId,
            checkoutPayload,
          },
        });
      }
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-24">
      <Link to="/cart" className="inline-flex items-center text-xs font-bold text-slate-600 hover:text-emerald-700 gap-1">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Cart</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Saved Addresses + Address Form + Payment Selection */}
        <form onSubmit={handlePlaceOrder} className="lg:col-span-7 space-y-6">
          {/* Saved Addresses Picker */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-emerald-600" />
                <span>1. Delivery Address</span>
              </h1>
              <button
                type="button"
                onClick={handleCaptureGpsPin}
                disabled={locating}
                className="text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-xl flex items-center gap-1.5"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                <span>{locating ? 'Detecting GPS...' : formData.lat ? 'GPS Pin Saved ✓' : 'Detect GPS Pin'}</span>
              </button>
            </div>

            {addresses.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => setSelectedAddressId(addr.id)}
                    className={`text-left p-3.5 rounded-2xl border-2 transition-all text-xs ${
                      selectedAddressId === addr.id
                        ? 'border-emerald-600 bg-emerald-50/50'
                        : 'border-slate-200 hover:border-emerald-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-black text-slate-900 uppercase text-[10px] bg-white px-2 py-0.5 rounded border border-slate-200">
                        {addr.label}
                      </span>
                      {addr.isDefault && (
                        <span className="text-[10px] font-bold text-emerald-700">Default</span>
                      )}
                    </div>
                    <p className="font-bold text-slate-900">{addr.fullName}</p>
                    <p className="text-slate-600 line-clamp-2">
                      {addr.houseNo}, {addr.street}, {addr.area}, {addr.city} - {addr.pincode}
                    </p>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAddressId('new');
                    setFormData((prev) => ({ ...prev, houseNo: '', street: '' }));
                  }}
                  className={`p-3.5 rounded-2xl border-2 border-dashed flex items-center justify-center gap-1.5 text-xs font-bold ${
                    selectedAddressId === 'new'
                      ? 'border-emerald-600 bg-emerald-50/40 text-emerald-800'
                      : 'border-slate-300 text-slate-600 hover:border-emerald-400'
                  }`}
                >
                  <Plus className="w-4 h-4" /> Use New Address
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-2xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">10-Digit Mobile *</label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">House / Flat No *</label>
                <input
                  type="text"
                  required
                  value={formData.houseNo}
                  onChange={(e) => setFormData({ ...formData, houseNo: e.target.value })}
                  placeholder="e.g. Plot 32, Flat 402"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Street / Road *</label>
                <input
                  type="text"
                  required
                  value={formData.street}
                  onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                  placeholder="e.g. Road No. 5"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Area / Landmark *</label>
                <input
                  type="text"
                  required
                  value={formData.area}
                  onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Pincode *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={formData.pincode}
                    onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-bold text-slate-700 mb-1">Delivery Instructions (Optional)</label>
              <input
                type="text"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Call on arrival / leave with security..."
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {selectedAddressId === 'new' && (
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveToBook}
                  onChange={(e) => setSaveToBook(e.target.checked)}
                  className="rounded text-emerald-600"
                />
                <span>Save this address to my profile</span>
              </label>
            )}
          </div>

          {/* 2. Payment Gateway Selection */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>2. Select Payment Method</span>
            </h2>

            <div className="space-y-3">
              {/* Razorpay Online Payment */}
              <label
                className={`block p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                  paymentMode === 'RAZORPAY'
                    ? 'border-emerald-600 bg-emerald-50/50'
                    : 'border-slate-200 hover:border-emerald-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentMode"
                      checked={paymentMode === 'RAZORPAY'}
                      onChange={() => setPaymentMode('RAZORPAY')}
                      className="mt-1 text-emerald-600"
                    />
                    <div>
                      <span className="text-sm font-black text-slate-900 flex items-center gap-2">
                        <Smartphone className="w-4 h-4 text-emerald-600" />
                        Pay Online via Razorpay
                      </span>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        UPI (Google Pay, PhonePe, Paytm), Debit/Credit Cards & Net Banking
                      </p>
                      {!isRazorpayConfigured() && (
                        <p className="text-[10px] text-amber-700 font-bold mt-1">
                          Note: Requires VITE_RAZORPAY_KEY_ID & Firebase Cloud Functions to process live transactions.
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-slate-400">
                    <CreditCard className="w-4 h-4" />
                  </div>
                </div>
              </label>

              {/* Cash on Delivery */}
              <label
                className={`block p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                  paymentMode === 'COD'
                    ? 'border-emerald-600 bg-emerald-50/50'
                    : 'border-slate-200 hover:border-emerald-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentMode"
                      checked={paymentMode === 'COD'}
                      onChange={() => setPaymentMode('COD')}
                      className="mt-1 text-emerald-600"
                    />
                    <div>
                      <span className="text-sm font-black text-slate-900 flex items-center gap-2">
                        <Banknote className="w-4 h-4 text-emerald-600" />
                        Cash on Delivery (COD)
                      </span>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Pay in cash when your fresh fruit box arrives at your doorstep.
                      </p>
                    </div>
                  </div>
                </div>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm uppercase tracking-wider rounded-2xl shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>
                {loading
                  ? 'Processing Order...'
                  : paymentMode === 'RAZORPAY'
                  ? `PAY ${formatCurrency(totalAmount)} ONLINE`
                  : `PLACE COD ORDER (${formatCurrency(totalAmount)})`}
              </span>
            </button>
          </div>
        </form>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-5 sticky top-24">
          <h3 className="text-lg font-black text-slate-900 border-b border-slate-100 pb-3">
            Order Summary ({cartItems.length} items)
          </h3>

          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {cartItems.map((item) => (
              <div
                key={item.cartKey || item.id}
                className="flex items-center justify-between text-xs py-2 border-b border-slate-50"
              >
                <div className="flex items-center gap-3">
                  <img src={item.imageUrl} alt={item.name} className="w-10 h-10 object-cover rounded-lg" />
                  <div>
                    <span className="font-bold text-slate-900 block">{item.name}</span>
                    <span className="text-[11px] text-slate-500">
                      {item.quantity} × {formatCurrency(item.price)} / {item.unit}
                    </span>
                  </div>
                </div>
                <span className="font-extrabold text-slate-900">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-xs pt-2 border-t border-slate-100">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-bold text-slate-900">{formatCurrency(subtotal)}</span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Coupon ({appliedCoupon?.code})</span>
                <span>-{formatCurrency(couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Delivery Charge</span>
              <span className="font-bold text-emerald-600">
                {deliveryCharge === 0 ? 'FREE' : formatCurrency(deliveryCharge)}
              </span>
            </div>
            <div className="flex justify-between text-base font-black text-slate-900 border-t border-slate-100 pt-3">
              <span>Total Payable</span>
              <span className="text-emerald-700">{formatCurrency(totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
