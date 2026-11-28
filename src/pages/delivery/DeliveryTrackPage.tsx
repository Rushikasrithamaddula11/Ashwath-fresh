import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Radio,
  PhoneCall,
  CheckCircle2,
  StopCircle,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { subscribeToOrderService } from '../../firebase/storeService';
import {
  startGpsTrackingWatch,
  stopGpsTrackingWatch,
  subscribeToLiveLocation,
} from '../../services/trackingService';
import LiveTrackingMap from '../../components/tracking/LiveTrackingMap';
import { formatCurrency, getOrderStatusColor } from '../../utils/formatters';
import { LiveLocation, Order } from '../../types/ecommerce';

export const DeliveryTrackPage = () => {
  const { orderId } = useParams();
  const { currentUser } = useAuth();
  const { settings, updateOrderStatus } = useData();
  const toast = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [liveLocation, setLiveLocation] = useState<LiveLocation | null>(null);
  const [gpsSharing, setGpsSharing] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const watchIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!orderId) return;
    const unsubOrder = subscribeToOrderService(orderId, (ord: Order) => setOrder(ord));
    const unsubLoc = subscribeToLiveLocation(orderId, (loc) => setLiveLocation(loc));

    return () => {
      if (unsubOrder) unsubOrder();
      if (unsubLoc) unsubLoc();
      if (watchIdRef.current !== null) {
        stopGpsTrackingWatch(orderId, watchIdRef.current);
      }
    };
  }, [orderId]);

  const handleStartDeliveryAndGps = async () => {
    if (!orderId) return;
    setGpsError('');

    if (order && order.orderStatus !== 'Out for Delivery') {
      await updateOrderStatus(orderId, 'Out for Delivery', null, {
        timelineNote: `Out for delivery with ${currentUser?.name || 'partner'}`,
      });
    }

    const watchId = startGpsTrackingWatch(
      orderId,
      currentUser?.uid || 'delivery-partner',
      currentUser?.name || 'Delivery Partner',
      () => {
        setGpsSharing(true);
      },
      (errMsg) => {
        setGpsError(errMsg);
        setGpsSharing(false);
      }
    );

    if (watchId !== null) {
      watchIdRef.current = watchId;
      setGpsSharing(true);
      toast?.success('Live GPS location sharing started!');
    }
  };

  const handleStopGps = async () => {
    if (!orderId) return;
    await stopGpsTrackingWatch(orderId, watchIdRef.current);
    watchIdRef.current = null;
    setGpsSharing(false);
    toast?.info('Live GPS sharing stopped.');
  };

  const handleMarkDelivered = async () => {
    if (!orderId || !order) return;
    await stopGpsTrackingWatch(orderId, watchIdRef.current);
    watchIdRef.current = null;
    setGpsSharing(false);

    const nextPaymentStatus = order.paymentMethod === 'COD' ? 'Paid' : order.paymentStatus;
    await updateOrderStatus(orderId, 'Delivered', nextPaymentStatus, {
      timelineNote: 'Delivered at doorstep and GPS sharing stopped automatically',
    });
    toast?.success(`Order ${orderId} marked as Delivered!`);
  };

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto py-12 text-center text-xs font-bold text-slate-500">
        Loading order {orderId}...
      </div>
    );
  }

  const isCompleted = ['Delivered', 'Cancelled', 'Refunded'].includes(order.orderStatus);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Link to="/delivery/orders" className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-emerald-700">
        <ArrowLeft className="w-4 h-4" /> Back to Assigned Orders
      </Link>

      {/* Rider GPS Cockpit Controls */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-4">
          <div>
            <span className="text-[10px] font-black uppercase text-emerald-700 block">
              Delivery Execution Cockpit
            </span>
            <h1 className="text-2xl font-black text-slate-900">Order #{order.orderId || order.id}</h1>
            <p className="text-xs text-slate-600">
              {order.customerName} • <strong>{order.paymentMethod}</strong> ({formatCurrency(order.totalAmount)})
            </p>
          </div>
          <span className={`px-3.5 py-1.5 rounded-full text-xs font-black border ${getOrderStatusColor(order.orderStatus)}`}>
            {order.orderStatus}
          </span>
        </div>

        {gpsError && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-semibold text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{gpsError}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          {!isCompleted && !gpsSharing && (
            <button
              onClick={handleStartDeliveryAndGps}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black px-5 py-3 rounded-2xl flex items-center gap-2 shadow-md"
            >
              <Radio className="w-4 h-4" />
              <span>Start Delivery & Share Live GPS</span>
            </button>
          )}

          {gpsSharing && (
            <button
              onClick={handleStopGps}
              className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-black px-5 py-3 rounded-2xl flex items-center gap-2"
            >
              <StopCircle className="w-4 h-4" />
              <span>Pause GPS Sharing</span>
            </button>
          )}

          {!isCompleted && (
            <button
              onClick={handleMarkDelivered}
              className="bg-slate-900 hover:bg-emerald-700 text-white text-xs font-black px-5 py-3 rounded-2xl flex items-center gap-2 shadow-md"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {order.paymentMethod === 'COD'
                  ? `Collect ₹${order.totalAmount} & Mark Delivered`
                  : 'Mark Order Delivered'}
              </span>
            </button>
          )}

          <a
            href={`tel:${order.phone}`}
            className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-5 py-3 rounded-2xl flex items-center gap-2"
          >
            <PhoneCall className="w-4 h-4 text-emerald-600" />
            <span>Call {order.phone}</span>
          </a>
        </div>
      </div>

      {/* Live Map Preview */}
      <LiveTrackingMap
        storeLat={settings.storeLat || 17.3457}
        storeLng={settings.storeLng || 78.5522}
        destLat={order.deliveryAddress?.lat || 17.3498}
        destLng={order.deliveryAddress?.lng || 78.5594}
        destLabel={`${order.deliveryAddress?.houseNo || ''}, ${order.deliveryAddress?.area || ''}`}
        liveLocation={liveLocation}
        orderStatus={order.orderStatus}
      />
    </div>
  );
};

export default DeliveryTrackPage;
