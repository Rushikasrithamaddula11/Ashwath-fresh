import React from 'react';
import { Link } from 'react-router-dom';
import { Truck, PackageCheck, Clock, Navigation, PhoneCall, MapPin } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { formatCurrency, getOrderStatusColor } from '../../utils/formatters';

export const DeliveryDashboardPage = () => {
  const { currentUser, isAdmin } = useAuth();
  const { orders } = useData();

  const myOrders = orders.filter(
    (o) =>
      isAdmin ||
      o.deliveryPartnerId === currentUser?.uid ||
      o.deliveryPartnerName === currentUser?.name
  );

  const activeDeliveries = myOrders.filter(
    (o) => !['Delivered', 'Cancelled', 'Refunded'].includes(o.orderStatus)
  );
  const completedDeliveries = myOrders.filter((o) => o.orderStatus === 'Delivered');
  const codPendingAmount = activeDeliveries
    .filter((o) => o.paymentMethod === 'COD' && o.paymentStatus !== 'Paid')
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900">Rider Dashboard</h1>
        <p className="text-xs text-slate-500">
          Welcome back, <strong>{currentUser?.name || 'Partner'}</strong> • Manage assigned fruit deliveries & share live GPS
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-emerald-700 text-white p-5 rounded-3xl shadow-md space-y-1">
          <span className="text-[11px] font-bold uppercase text-emerald-200 flex items-center gap-1.5">
            <Truck className="w-4 h-4" /> Active Assignments
          </span>
          <p className="text-3xl font-black">{activeDeliveries.length}</p>
        </div>
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
            <PackageCheck className="w-4 h-4 text-emerald-600" /> Completed
          </span>
          <p className="text-3xl font-black text-slate-900">{completedDeliveries.length}</p>
        </div>
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-1">
          <span className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-amber-500" /> COD Cash to Collect
          </span>
          <p className="text-3xl font-black text-amber-700">{formatCurrency(codPendingAmount)}</p>
        </div>
      </div>

      {/* Active Deliveries List */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex justify-between items-center border-b border-slate-100 pb-3">
          <h2 className="text-base font-black text-slate-900">Active Assigned Orders</h2>
          <Link to="/delivery/orders" className="text-xs font-bold text-emerald-700 hover:underline">
            Manage All →
          </Link>
        </div>

        {activeDeliveries.length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center">
            No active deliveries assigned right now. Admin can assign orders to you from the Admin Orders panel.
          </p>
        ) : (
          <div className="space-y-4">
            {activeDeliveries.map((order) => {
              const oid = order.orderId || order.id;
              return (
                <div
                  key={oid}
                  className="p-4 rounded-2xl border border-slate-200 hover:border-emerald-300 space-y-3 bg-slate-50/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-black text-sm text-slate-900">{oid}</span>
                      <span className="text-xs text-slate-600 block font-semibold">
                        {order.customerName} • {order.phone}
                      </span>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-[11px] font-extrabold border ${getOrderStatusColor(order.orderStatus)}`}>
                      {order.orderStatus}
                    </span>
                  </div>

                  {order.deliveryAddress && (
                    <p className="text-xs text-slate-600 flex items-start gap-1.5">
                      <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>
                        {order.deliveryAddress.houseNo}, {order.deliveryAddress.street},{' '}
                        {order.deliveryAddress.area}, {order.deliveryAddress.city} -{' '}
                        {order.deliveryAddress.pincode}
                      </span>
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link
                      to={`/delivery/track/${oid}`}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-4 py-2 rounded-xl flex items-center gap-1.5"
                    >
                      <Navigation className="w-3.5 h-3.5" /> Open GPS Delivery Cockpit
                    </Link>
                    <a
                      href={`tel:${order.phone}`}
                      className="bg-white border border-slate-200 text-slate-800 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5"
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-emerald-600" /> Call Customer
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default DeliveryDashboardPage;
