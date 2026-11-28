import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  Navigation,
  XCircle,
  MapPin,
  Phone,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { subscribeToOrderService } from '../../firebase/storeService';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, getOrderStatusColor, getPaymentStatusColor } from '../../utils/formatters';
import { Order } from '../../types/ecommerce';

export const OrderDetailPage = () => {
  const { orderId } = useParams();
  const { updateOrderStatus } = useData();
  const toast = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    const unsub = subscribeToOrderService(orderId, (data: Order) => {
      setOrder(data);
    });
    return () => unsub && unsub();
  }, [orderId]);

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-sm font-bold text-slate-600">Loading order details...</p>
        <Link to="/orders" className="text-xs font-bold text-emerald-700 hover:underline">
          ← Back to My Orders
        </Link>
      </div>
    );
  }

  const canCancel = ['Pending', 'Payment Processing', 'Confirmed', 'Accepted'].includes(order.orderStatus);

  const handleCancelOrder = async () => {
    const reason = window.prompt('Reason for cancelling this order (optional):') ?? '';
    setCancelling(true);
    try {
      const nextPayStatus = order.paymentStatus === 'Paid' ? 'Refund Initiated' : order.paymentStatus;
      const nextStatus = order.paymentStatus === 'Paid' ? 'Refund Initiated' : 'Cancelled';
      await updateOrderStatus(order.orderId || order.id, nextStatus, nextPayStatus, {
        cancellationReason: reason || 'Cancelled by customer',
        timelineNote:
          order.paymentStatus === 'Paid'
            ? 'Order cancelled by customer — refund initiated'
            : 'Order cancelled by customer',
      });
      toast?.info(
        order.paymentStatus === 'Paid'
          ? 'Order cancelled. Refund has been initiated!'
          : 'Order cancelled successfully.'
      );
    } catch (err: any) {
      toast?.error(err?.message || 'Unable to cancel order.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to="/orders" className="inline-flex items-center text-xs font-bold text-slate-600 hover:text-emerald-700 gap-1">
          <ArrowLeft className="w-4 h-4" /> Back to My Orders
        </Link>
        <div className="flex flex-wrap gap-2">
          <Link
            to={`/track/${order.orderId || order.id}`}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl flex items-center gap-1.5"
          >
            <Navigation className="w-3.5 h-3.5" /> Track Live
          </Link>
          <button
            onClick={() => window.print()}
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" /> Print Invoice
          </button>
          {canCancel && (
            <button
              onClick={handleCancelOrder}
              disabled={cancelling}
              className="bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5"
            >
              <XCircle className="w-3.5 h-3.5" /> {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
        </div>
      </div>

      {/* Printable Invoice Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b border-slate-100 pb-6">
          <div>
            <span className="text-xs font-black text-emerald-700 uppercase tracking-wider">ASHWATH FRESH</span>
            <h1 className="text-2xl font-black text-slate-900">Tax Invoice / Order #{order.orderId || order.id}</h1>
            <p className="text-xs text-slate-500 mt-0.5">Placed on {formatDate(order.createdAt)}</p>
          </div>
          <div className="flex flex-col items-start sm:items-end gap-1.5">
            <span className={`px-3 py-1 rounded-full text-xs font-extrabold border ${getOrderStatusColor(order.orderStatus)}`}>
              {order.orderStatus}
            </span>
            <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getPaymentStatusColor(order.paymentStatus)}`}>
              {order.paymentMethod} • {order.paymentStatus}
            </span>
          </div>
        </div>

        {/* Addresses & Payment Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          <div className="bg-slate-50 p-4 rounded-2xl space-y-1.5">
            <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Delivery Address</span>
            <p className="font-bold text-slate-900">{order.customerName}</p>
            <p className="text-slate-600 flex items-center gap-1">
              <Phone className="w-3 h-3" /> {order.phone}
            </p>
            {order.deliveryAddress && (
              <p className="text-slate-600 flex items-start gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  {order.deliveryAddress.houseNo}, {order.deliveryAddress.street}, {order.deliveryAddress.area},{' '}
                  {order.deliveryAddress.city} - {order.deliveryAddress.pincode}
                </span>
              </p>
            )}
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl space-y-1.5">
            <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Store & Payment Info</span>
            <p className="font-bold text-slate-900">ASHWATH Fresh Fruits & Products</p>
            <p className="text-slate-600">
              Plot No. 32, H.No. 7-2-32/P, Road No. 5, Durga Nagar, Bairamalguda, Hyderabad – 500079
            </p>
            {order.razorpayPaymentId && (
              <p className="font-mono text-[11px] text-emerald-700 pt-1">
                Razorpay Payment ID: {order.razorpayPaymentId}
              </p>
            )}
            {order.refundId && (
              <p className="font-mono text-[11px] text-orange-700">
                Refund ID: {order.refundId}
              </p>
            )}
          </div>
        </div>

        {/* Itemized Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-bold border-y border-slate-100">
              <tr>
                <th className="p-3">Item</th>
                <th className="p-3">Unit</th>
                <th className="p-3">Price</th>
                <th className="p-3">Qty</th>
                <th className="p-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(order.items || []).map((item, idx) => (
                <tr key={idx}>
                  <td className="p-3 font-bold text-slate-900">{item.name}</td>
                  <td className="p-3 text-slate-600">{item.unit || 'Kg'}</td>
                  <td className="p-3 text-slate-700">{formatCurrency(item.price)}</td>
                  <td className="p-3 text-slate-700">{item.quantity}</td>
                  <td className="p-3 text-right font-extrabold text-slate-900">
                    {formatCurrency(item.price * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end border-t border-slate-100 pt-4">
          <div className="w-full max-w-xs space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-bold text-slate-900">{formatCurrency(order.subtotal)}</span>
            </div>
            {Number(order.discountAmount) > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Coupon Discount ({order.couponCode})</span>
                <span>-{formatCurrency(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Delivery Charge</span>
              <span className="font-bold text-emerald-700">
                {Number(order.deliveryCharge) === 0 ? 'FREE' : formatCurrency(order.deliveryCharge)}
              </span>
            </div>
            <div className="flex justify-between text-base font-black text-slate-900 border-t border-slate-200 pt-2">
              <span>Grand Total</span>
              <span className="text-emerald-700">{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Timeline */}
        {Array.isArray(order.timeline) && order.timeline.length > 0 && (
          <div className="border-t border-slate-100 pt-5 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Order Timeline</h3>
            <div className="space-y-2">
              {order.timeline.map((t, i) => (
                <div key={i} className="flex items-start gap-3 text-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900">{t.status}</span>
                    <span className="text-slate-400 ml-2 text-[11px]">{formatDate(t.timestamp)}</span>
                    {t.note && <p className="text-slate-600 text-[11px]">{t.note}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {order.cancellationReason && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Cancellation Note: {order.cancellationReason}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderDetailPage;
