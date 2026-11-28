import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  PhoneCall,
  UserCheck,
  PackageCheck,
  ChefHat,
  Truck,
  Sparkles,
  FileText,
} from 'lucide-react';
import { subscribeToOrderService } from '../../firebase/storeService';
import { subscribeToLiveLocation } from '../../services/trackingService';
import { useData } from '../../context/DataContext';
import LiveTrackingMap from '../../components/tracking/LiveTrackingMap';
import {
  ORDER_LIFECYCLE_STEPS,
  formatCurrency,
  formatDate,
  getOrderStatusColor,
} from '../../utils/formatters';
import { LiveLocation, Order } from '../../types/ecommerce';

export const TrackOrderPage = () => {
  const { orderId } = useParams();
  const { settings } = useData();
  const [order, setOrder] = useState<Order | null>(null);
  const [liveLocation, setLiveLocation] = useState<LiveLocation | null>(null);

  useEffect(() => {
    if (!orderId) return;
    const unsubOrder = subscribeToOrderService(orderId, (ord: Order) => {
      setOrder(ord);
    });
    const unsubLoc = subscribeToLiveLocation(orderId, (loc) => {
      setLiveLocation(loc);
    });

    return () => {
      if (unsubOrder) unsubOrder();
      if (unsubLoc) unsubLoc();
    };
  }, [orderId]);

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4 pb-24">
        <Clock className="w-10 h-10 text-emerald-600 mx-auto animate-pulse" />
        <h2 className="text-xl font-black text-slate-900">Loading Live Tracking for #{orderId}...</h2>
        <Link to="/orders" className="text-xs font-bold text-emerald-700 hover:underline">
          ← View All Orders
        </Link>
      </div>
    );
  }

  const currentStepIdx = ORDER_LIFECYCLE_STEPS.indexOf(order.orderStatus);
  const isCancelled = ['Cancelled', 'Refund Initiated', 'Refunded'].includes(order.orderStatus);

  const stepIcons: Record<string, React.ReactNode> = {
    Confirmed: <CheckCircle2 className="w-4 h-4" />,
    Accepted: <UserCheck className="w-4 h-4" />,
    Preparing: <ChefHat className="w-4 h-4" />,
    Packed: <PackageCheck className="w-4 h-4" />,
    'Out for Delivery': <Truck className="w-4 h-4" />,
    Delivered: <Sparkles className="w-4 h-4" />,
  };

  const destLabel = order.deliveryAddress
    ? `${order.deliveryAddress.houseNo}, ${order.deliveryAddress.area}, ${order.deliveryAddress.city}`
    : 'Customer Address';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/orders" className="inline-flex items-center text-xs font-bold text-slate-600 hover:text-emerald-700 gap-1">
          <ArrowLeft className="w-4 h-4" /> Back to My Orders
        </Link>
        <Link
          to={`/orders/${order.orderId || order.id}`}
          className="text-xs font-bold text-slate-700 bg-white border border-slate-200 px-4 py-2 rounded-xl flex items-center gap-1.5"
        >
          <FileText className="w-3.5 h-3.5" /> View Invoice
        </Link>
      </div>

      {/* Order Status Banner */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <span className="text-[10px] font-extrabold uppercase text-slate-400 block">
              Real-Time Order Tracking
            </span>
            <h1 className="text-2xl font-black text-slate-900">
              Order #{order.orderId || order.id}
            </h1>
            <p className="text-xs text-slate-500">Placed {formatDate(order.createdAt)}</p>
          </div>
          <span className={`px-4 py-1.5 rounded-full text-xs font-black border ${getOrderStatusColor(order.orderStatus)}`}>
            {order.orderStatus}
          </span>
        </div>

        {/* Blinkit-Style Step Progress Bar */}
        {!isCancelled && (
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 pt-2">
            {ORDER_LIFECYCLE_STEPS.map((step, idx) => {
              const completed = currentStepIdx >= idx;
              const isCurrent = currentStepIdx === idx;
              return (
                <div
                  key={step}
                  className={`p-3 rounded-2xl border text-center space-y-1.5 transition-all ${
                    isCurrent
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md scale-[1.02]'
                      : completed
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                      : 'bg-slate-50 text-slate-400 border-slate-200'
                  }`}
                >
                  <div className="flex justify-center">{stepIcons[step]}</div>
                  <span className="text-[11px] font-extrabold block leading-tight">{step}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Google Maps Live GPS Tracking */}
      {!isCancelled && (
        <LiveTrackingMap
          storeLat={settings.storeLat || 17.3457}
          storeLng={settings.storeLng || 78.5522}
          destLat={order.deliveryAddress?.lat || 17.3498}
          destLng={order.deliveryAddress?.lng || 78.5594}
          destLabel={destLabel}
          liveLocation={liveLocation}
          orderStatus={order.orderStatus}
        />
      )}

      {/* Assigned Delivery Partner + Order Items */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-3">
          <h3 className="text-sm font-black text-slate-900">Delivery Partner</h3>
          {order.deliveryPartnerName ? (
            <div className="flex items-center justify-between bg-emerald-50 p-4 rounded-2xl border border-emerald-200">
              <div>
                <p className="text-sm font-black text-slate-900">{order.deliveryPartnerName}</p>
                <p className="text-xs text-emerald-700 font-semibold">
                  Assigned Fresh Fruit Rider
                </p>
              </div>
              {order.deliveryPartnerPhone && (
                <a
                  href={`tel:${order.deliveryPartnerPhone}`}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl flex items-center gap-1.5"
                >
                  <PhoneCall className="w-3.5 h-3.5" /> Call Rider
                </a>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-500 bg-slate-50 p-4 rounded-2xl">
              A delivery partner will be assigned shortly once your fruit order is packed.
            </p>
          )}
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-black text-slate-900">Order Items ({(order.items || []).length})</h3>
            <span className="text-sm font-black text-emerald-700">{formatCurrency(order.totalAmount)}</span>
          </div>
          <div className="space-y-1.5 text-xs">
            {(order.items || []).map((item, idx) => (
              <div key={idx} className="flex justify-between py-1 border-b border-slate-50 last:border-b-0">
                <span className="text-slate-700 font-semibold">
                  {item.name} × {item.quantity} ({item.unit})
                </span>
                <span className="font-bold text-slate-900">{formatCurrency(item.price * item.quantity)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrackOrderPage;
