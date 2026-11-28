import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { CheckCircle2, MapPin, Navigation, FileText, ArrowRight } from 'lucide-react';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const PaymentSuccessPage = () => {
  const location = useLocation();
  const order = location.state?.order;

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-8 pb-24">
      <div className="bg-white rounded-3xl p-8 sm:p-10 border border-emerald-200 shadow-lg text-center space-y-4">
        <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-12 h-12" />
        </div>
        <span className="inline-block bg-emerald-50 text-emerald-800 text-[11px] font-black uppercase px-3 py-1 rounded-full">
          {order?.paymentStatus === 'Paid' ? 'Payment Verified & Order Confirmed' : 'Order Confirmed'}
        </span>
        <h1 className="text-3xl font-black text-slate-900">Thank You for Your Order!</h1>
        {order && (
          <p className="text-xs text-slate-600">
            Order ID: <strong className="font-mono text-slate-900">{order.orderId || order.id}</strong>
            {order.razorpayPaymentId && (
              <>
                {' '}
                • Transaction ID: <strong className="font-mono text-emerald-700">{order.razorpayPaymentId}</strong>
              </>
            )}
          </p>
        )}
      </div>

      {order && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-5 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-slate-400 block text-[10px] font-bold uppercase">Payment Method</span>
              <span className="font-extrabold text-slate-900">{order.paymentMethod}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] font-bold uppercase">Payment Status</span>
              <span className="font-extrabold text-emerald-700">{order.paymentStatus}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] font-bold uppercase">Total Amount</span>
              <span className="font-extrabold text-slate-900">{formatCurrency(order.totalAmount)}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] font-bold uppercase">Order Time</span>
              <span className="font-bold text-slate-700">{formatDate(order.createdAt)}</span>
            </div>
          </div>

          {order.deliveryAddress && (
            <div className="bg-slate-50 p-4 rounded-2xl flex items-start gap-2">
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-slate-700">
                <strong>Delivering to:</strong> {order.deliveryAddress.fullName}, {order.deliveryAddress.houseNo},{' '}
                {order.deliveryAddress.street}, {order.deliveryAddress.area}, {order.deliveryAddress.city} -{' '}
                {order.deliveryAddress.pincode}
              </p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              to={`/track/${order.orderId || order.id}`}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 px-5 rounded-2xl flex items-center justify-center gap-2 shadow-md"
            >
              <Navigation className="w-4 h-4" />
              <span>Track Live Delivery</span>
            </Link>
            <Link
              to={`/orders/${order.orderId || order.id}`}
              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold py-3.5 px-5 rounded-2xl flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" />
              <span>View Order Invoice</span>
            </Link>
          </div>
        </div>
      )}

      <div className="text-center">
        <Link to="/shop" className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline">
          <span>Continue Shopping Fresh Fruits</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
};

export default PaymentSuccessPage;
