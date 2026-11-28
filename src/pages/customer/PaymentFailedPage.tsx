import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { AlertCircle, RefreshCw, Banknote, ArrowLeft } from 'lucide-react';
import { initiateRazorpayPayment, placeCodOrder } from '../../services/paymentService';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';

export const PaymentFailedPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { clearCart } = useCart();
  const { refreshData } = useData();

  const { message, orderId, checkoutPayload } = location.state || {};
  const [retrying, setRetrying] = useState(false);
  const [errorMsg, setErrorMsg] = useState(
    message || 'Payment could not be completed. No funds were captured, or any pending hold will auto-refund.'
  );

  const handleRetryOnline = async () => {
    if (!checkoutPayload) {
      navigate('/checkout');
      return;
    }
    setRetrying(true);
    await initiateRazorpayPayment(
      checkoutPayload,
      async (verifiedOrder) => {
        setRetrying(false);
        await refreshData();
        clearCart();
        navigate('/payment/success', { state: { order: verifiedOrder } });
      },
      (failInfo) => {
        setRetrying(false);
        setErrorMsg(failInfo.message);
      }
    );
  };

  const handleSwitchToCod = async () => {
    if (!checkoutPayload) {
      navigate('/checkout');
      return;
    }
    setRetrying(true);
    try {
      const codOrder = await placeCodOrder(checkoutPayload);
      await refreshData();
      clearCart();
      navigate('/payment/success', { state: { order: codOrder } });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not place COD order.');
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-14 space-y-6 pb-24">
      <div className="bg-white rounded-3xl p-8 border border-rose-200 shadow-lg text-center space-y-5">
        <div className="w-20 h-20 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
          <AlertCircle className="w-12 h-12" />
        </div>
        <div className="space-y-2">
          <span className="text-[11px] font-black uppercase text-rose-600 tracking-wider">
            Payment Incomplete
          </span>
          <h1 className="text-2xl font-black text-slate-900">Payment Failed or Cancelled</h1>
          {orderId && (
            <p className="text-xs text-slate-500">
              Reference Order: <strong className="font-mono">{orderId}</strong>
            </p>
          )}
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-3.5 rounded-2xl leading-relaxed">
            {errorMsg}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            onClick={handleRetryOnline}
            disabled={retrying}
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-3.5 px-5 rounded-2xl flex items-center justify-center gap-2 shadow-md"
          >
            <RefreshCw className={`w-4 h-4 ${retrying ? 'animate-spin' : ''}`} />
            <span>Retry Online Payment</span>
          </button>

          {checkoutPayload && (
            <button
              onClick={handleSwitchToCod}
              disabled={retrying}
              className="flex-1 bg-amber-400 hover:bg-amber-300 text-emerald-950 font-black text-xs py-3.5 px-5 rounded-2xl flex items-center justify-center gap-2"
            >
              <Banknote className="w-4 h-4" />
              <span>Place as Cash on Delivery</span>
            </button>
          )}
        </div>

        <div className="pt-2">
          <Link to="/cart" className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-800">
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Cart
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PaymentFailedPage;
