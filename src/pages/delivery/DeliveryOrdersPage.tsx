import React from 'react';
import { Link } from 'react-router-dom';
import { Navigation, PhoneCall, MapPin, CheckCircle2, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate, getOrderStatusColor } from '../../utils/formatters';

export const DeliveryOrdersPage = () => {
  const { currentUser, isAdmin } = useAuth();
  const { orders, updateOrderStatus } = useData();
  const toast = useToast();

  const myOrders = orders.filter(
    (o) =>
      (isAdmin ||
        o.deliveryPartnerId === currentUser?.uid ||
        o.deliveryPartnerName === currentUser?.name) &&
      !['Delivered', 'Cancelled', 'Refunded'].includes(o.orderStatus)
  );

  const handleAccept = async (orderId: string) => {
    await updateOrderStatus(orderId, 'Accepted', null, {
      timelineNote: `Accepted by delivery partner ${currentUser?.name}`,
    });
    toast?.success(`Accepted order ${orderId}`);
  };

  const handleReject = async (orderId: string) => {
    await updateOrderStatus(orderId, null, null, {
      deliveryPartnerId: null,
      deliveryPartnerName: null,
      deliveryPartnerPhone: null,
      timelineNote: `Assignment declined by ${currentUser?.name}`,
    });
    toast?.info(`Declined order ${orderId}`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900">Assigned Deliveries</h1>
        <p className="text-xs text-slate-500">Accept assignments, navigate to customers, and share live GPS</p>
      </div>

      {myOrders.length === 0 ? (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center text-xs text-slate-500">
          No pending assigned deliveries.
        </div>
      ) : (
        <div className="space-y-4">
          {myOrders.map((order) => {
            const oid = order.orderId || order.id;
            const mapUrl = order.deliveryAddress?.lat
              ? `https://www.google.com/maps/dir/?api=1&destination=${order.deliveryAddress.lat},${order.deliveryAddress.lng}`
              : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                  `${order.deliveryAddress?.houseNo || ''} ${order.deliveryAddress?.area || ''} ${
                    order.deliveryAddress?.city || 'Hyderabad'
                  }`
                )}`;

            return (
              <div key={oid} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex flex-wrap justify-between items-start gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <span className="font-mono font-black text-sm text-slate-900">{oid}</span>
                    <span className="text-xs text-slate-500 block">{formatDate(order.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                      {order.paymentMethod} • {formatCurrency(order.totalAmount)}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-[11px] font-extrabold border ${getOrderStatusColor(order.orderStatus)}`}>
                      {order.orderStatus}
                    </span>
                  </div>
                </div>

                <div className="text-xs space-y-1">
                  <p className="font-extrabold text-slate-900">
                    {order.customerName} ({order.phone})
                  </p>
                  <p className="text-slate-600 flex items-start gap-1.5">
                    <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      {order.deliveryAddress?.houseNo}, {order.deliveryAddress?.street},{' '}
                      {order.deliveryAddress?.area}, {order.deliveryAddress?.city} -{' '}
                      {order.deliveryAddress?.pincode}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  {['Pending', 'Confirmed'].includes(order.orderStatus) && (
                    <>
                      <button
                        onClick={() => handleAccept(oid)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                      </button>
                      <button
                        onClick={() => handleReject(oid)}
                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </>
                  )}
                  <Link
                    to={`/delivery/track/${oid}`}
                    className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold px-4 py-2 rounded-xl flex items-center gap-1.5"
                  >
                    <Navigation className="w-3.5 h-3.5" /> Start Delivery & Share GPS
                  </Link>
                  <a
                    href={mapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Navigate in Maps
                  </a>
                  <a
                    href={`tel:${order.phone}`}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-emerald-600" /> Call
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default DeliveryOrdersPage;
