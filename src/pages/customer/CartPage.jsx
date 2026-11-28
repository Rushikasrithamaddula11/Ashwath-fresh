import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  AlertTriangle,
  ShieldCheck,
  ArrowLeft,
  Tag,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';

export const CartPage = () => {
  const {
    cartItems,
    updateQuantity,
    removeFromCart,
    clearCart,
    subtotal,
    productDiscountSavings,
    appliedCoupon,
    couponDiscount,
    validateAndApplyCoupon,
    removeCoupon,
    deliveryCharge,
    freeDeliveryThreshold,
    totalAmount,
    minimumOrderValue,
    meetsMinimumOrder,
    amountNeededForMinimum,
  } = useCart();

  const { coupons } = useData();
  const toast = useToast();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');

  const handleApplyCoupon = (codeToApply) => {
    setCouponError('');
    try {
      const applied = validateAndApplyCoupon(codeToApply ?? couponInput);
      toast?.success(`Coupon ${applied.code} applied!`);
      setCouponInput('');
    } catch (err) {
      setCouponError(err.message);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center space-y-6 pb-24">
        <div className="w-24 h-24 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-100">
          <ShoppingBag className="w-11 h-11" />
        </div>
        <div className="space-y-2 max-w-sm mx-auto">
          <h2 className="text-2xl font-black text-slate-900">Your Fruit Basket is Empty</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Add crisp apples, sweet mangoes, fresh juices, or Ashwath Fresh Palakova to get started. Minimum order ₹200.
          </p>
        </div>
        <Link
          to="/shop"
          className="inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-8 py-3.5 rounded-2xl text-xs shadow-md"
        >
          <span>Shop Fresh Fruits</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const progressPct = Math.min(100, Math.round((subtotal / minimumOrderValue) * 100));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-24">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Shopping Cart</h1>
          <p className="text-xs text-slate-500">Review items, apply coupons & verify ₹200 minimum order</p>
        </div>
        <button
          onClick={clearCart}
          className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center space-x-1"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Cart</span>
        </button>
      </div>

      {/* Minimum Order Progress Bar */}
      <div
        className={`rounded-2xl p-4 sm:p-5 border-2 space-y-3 ${
          meetsMinimumOrder
            ? 'bg-emerald-50/60 border-emerald-200'
            : 'bg-amber-50 border-amber-300'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {meetsMinimumOrder ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            )}
            <div className="text-xs">
              {meetsMinimumOrder ? (
                <span className="font-extrabold text-emerald-900">
                  Minimum order of ₹{minimumOrderValue} met! Checkout is unlocked.
                </span>
              ) : (
                <span className="font-extrabold text-amber-950">
                  Minimum order value is ₹{minimumOrderValue}. Add{' '}
                  <strong className="text-rose-700">₹{amountNeededForMinimum}</strong> more to enable checkout.
                </span>
              )}
            </div>
          </div>
          {!meetsMinimumOrder && (
            <Link
              to="/shop"
              className="shrink-0 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-4 py-2 rounded-xl text-center"
            >
              Add More Fruits
            </Link>
          )}
        </div>
        <div className="w-full bg-white/80 h-2 rounded-full overflow-hidden border border-slate-200/50">
          <div
            className={`h-full transition-all duration-300 ${
              meetsMinimumOrder ? 'bg-emerald-600' : 'bg-amber-500'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Cart Items */}
        <div className="lg:col-span-8 space-y-3">
          {cartItems.map((item) => {
            const key = item.cartKey || `${item.productId || item.id}__${item.unit}`;
            return (
              <div
                key={key}
                className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4"
              >
                <div className="flex items-center space-x-4 w-full sm:w-auto">
                  <img
                    src={item.imageUrl || 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&q=80&w=300'}
                    alt={item.name}
                    className="w-16 h-16 object-cover rounded-xl border border-slate-100 shrink-0"
                  />
                  <div>
                    <span className="text-[10px] font-extrabold text-emerald-600 uppercase tracking-wider block">
                      {item.category}
                    </span>
                    <Link
                      to={`/product/${item.slug || item.productId || item.id}`}
                      className="text-sm font-extrabold text-slate-900 hover:text-emerald-700"
                    >
                      {item.name}
                    </Link>
                    <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
                      <span>{formatCurrency(item.price)} / {item.unit}</span>
                      {item.originalPrice > item.price && (
                        <span className="line-through text-slate-400">{formatCurrency(item.originalPrice)}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto space-x-5 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                  <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50 p-1">
                    <button
                      onClick={() => updateQuantity(key, item.quantity - 1)}
                      className="p-1 hover:bg-white rounded text-slate-700"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-black text-slate-900">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(key, item.quantity + 1)}
                      className="p-1 hover:bg-white rounded text-slate-700"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right min-w-[64px]">
                    <span className="text-sm font-black text-slate-900 block">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>

                  <button
                    onClick={() => removeFromCart(key)}
                    className="text-slate-400 hover:text-rose-600 p-1 transition-colors"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}

          <div className="pt-2">
            <Link to="/shop" className="inline-flex items-center text-xs font-bold text-emerald-700 hover:underline">
              <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Add More Fresh Fruits
            </Link>
          </div>
        </div>

        {/* Summary & Coupons */}
        <div className="lg:col-span-4 space-y-4">
          {/* Coupons Box */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
              <Tag className="w-4 h-4 text-orange-500" /> Apply Coupon Code
            </h3>

            {appliedCoupon ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-between">
                <div>
                  <span className="text-xs font-black text-emerald-900 block">
                    {appliedCoupon.code} Applied!
                  </span>
                  <span className="text-[11px] text-emerald-700">
                    You save {formatCurrency(couponDiscount)}
                  </span>
                </div>
                <button
                  onClick={removeCoupon}
                  className="text-slate-500 hover:text-rose-600 p-1"
                  title="Remove coupon"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter code (e.g. FRESH10)"
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold uppercase focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon()}
                    className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded-xl"
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p className="text-[11px] font-bold text-rose-600">{couponError}</p>}

                {/* Quick Apply Available Coupons */}
                <div className="pt-1 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Available Offers
                  </span>
                  {coupons
                    .filter((c) => c.active)
                    .slice(0, 3)
                    .map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleApplyCoupon(c.code)}
                        className="w-full text-left p-2 rounded-xl border border-dashed border-amber-300 bg-amber-50/50 hover:bg-amber-50 flex items-center justify-between text-[11px]"
                      >
                        <span>
                          <strong className="text-amber-900">{c.code}</strong> — {c.title}
                        </span>
                        <span className="text-emerald-700 font-extrabold">Apply</span>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>

          {/* Order Summary */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-5">
            <h3 className="text-base font-black text-slate-900 border-b border-slate-100 pb-3">
              Bill Summary
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Item Subtotal ({cartItems.length} items)</span>
                <span className="font-bold text-slate-900">{formatCurrency(subtotal)}</span>
              </div>

              {productDiscountSavings > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Product Discount Savings</span>
                  <span>-{formatCurrency(productDiscountSavings)}</span>
                </div>
              )}

              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span>-{formatCurrency(couponDiscount)}</span>
                </div>
              )}

              <div className="flex justify-between text-slate-600">
                <span>
                  Delivery Charge{' '}
                  {deliveryCharge > 0 && (
                    <span className="text-[10px] text-slate-400">
                      (Free above ₹{freeDeliveryThreshold})
                    </span>
                  )}
                </span>
                <span className="font-bold text-slate-900">
                  {deliveryCharge === 0 ? (
                    <strong className="text-emerald-600">FREE</strong>
                  ) : (
                    formatCurrency(deliveryCharge)
                  )}
                </span>
              </div>

              <div className="border-t border-slate-100 pt-3 flex justify-between text-sm font-black text-slate-900">
                <span>Final Payable</span>
                <span className="text-xl text-emerald-700">{formatCurrency(totalAmount)}</span>
              </div>
            </div>

            <div>
              <button
                onClick={() => navigate('/checkout')}
                disabled={!meetsMinimumOrder}
                className={`w-full py-4 rounded-2xl font-black text-xs tracking-wider uppercase flex items-center justify-center space-x-2 transition-all ${
                  meetsMinimumOrder
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {!meetsMinimumOrder && (
                <p className="text-[11px] text-rose-600 font-bold text-center mt-2">
                  Checkout disabled below ₹{minimumOrderValue} subtotal.
                </p>
              )}
            </div>

            <div className="bg-slate-50 p-3.5 rounded-2xl text-[11px] text-slate-600 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Pay securely via UPI, Google Pay, Cards, NetBanking or COD.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
