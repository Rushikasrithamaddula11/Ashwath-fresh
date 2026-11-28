import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Package, Navigation, FileText, ChevronRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { getCustomerOrdersService } from '../../firebase/storeService';
import { formatCurrency, formatDate, getOrderStatusColor, getPaymentStatusColor } from '../../utils/formatters';

export const MyOrdersPage = () => {
  const { currentUser } = useAuth();
  const { orders: globalOrders } = useData();
  const [customerOrders, setCustomerOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      try {
        if (currentUser) {
          const userOrders = await getCustomerOrdersService(
            currentUser.uid,
            currentUser.phone,
            currentUser.email
          );
          setCustomerOrders(userOrders);
        } else {
          setCustomerOrders([]);
        }
      } catch (e) {
        console.error('Error fetching customer orders:', e);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [currentUser, globalOrders]);

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-5 pb-24">
        <Package className="w-14 h-14 text-emerald-600 mx-auto" />
        <h1 className="text-2xl font-black text-slate-900">Sign In to View Your Orders</h1>
        <p className="text-xs text-slate-500">
          Track live fruit delivery, view order history, and download invoices.
        </p>
        <Link
          to="/login"
          state={{ from: '/orders' }}
          className="inline-block bg-emerald-600 text-white font-bold text-xs px-7 py-3.5 rounded-2xl shadow-md"
        >
          Sign In to My Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-24">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">My Orders & Tracking</h1>
          <p className="text-xs text-slate-500">Live status updates, delivery tracking & invoices</p>
        </div>
        <Link to="/shop" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl">
          Order Fresh Fruits
        </Link>
      </div>

      {loading ? (
        <div className="p-12 text-center text-xs font-bold text-slate-500">Loading your orders...</div>
      ) : customerOrders.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 max-w-md mx-auto space-y-4">
          <Package className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-lg font-bold text-slate-900">No Orders Placed Yet</h3>
          <p className="text-xs text-slate-500">Start shopping farm-fresh fruits with ₹200 minimum order.</p>
          <Link to="/shop" className="inline-block bg-emerald-600 text-white text-xs font-bold px-6 py-2.5 rounded-xl">
            Browse Fruit Shop
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {customerOrders.map((order) => {
            const oid = order.orderId || order.id;
            return (
              <div
                key={oid}
                className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow space-y-4"
              >
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Order ID</span>
                    <span className="text-sm font-black text-slate-900 font-mono">{oid}</span>
                    <span className="text-xs text-slate-500 block">{formatDate(order.createdAt)}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-[11px] font-extrabold border ${getPaymentStatusColor(order.paymentStatus)}`}>
                      {order.paymentMethod}: {order.paymentStatus}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-[11px] font-extrabold border ${getOrderStatusColor(order.orderStatus)}`}>
                      {order.orderStatus}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {(order.items || []).map((item, i) => (
                    <div key={i} className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-800">
                        {item.name} ({item.quantity} × {item.unit || 'Kg'})
                      </span>
                      <span className="font-bold text-slate-900">{formatCurrency(item.price * item.quantity)}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Total Amount</span>
                    <span className="text-lg font-black text-emerald-700">{formatCurrency(order.totalAmount)}</span>
                  </div>

                  <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                    <Link
                      to={`/track/${oid}`}
                      className="flex-1 sm:flex-initial bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      <span>Live Track</span>
                    </Link>
                    <Link
                      to={`/orders/${oid}`}
                      className="flex-1 sm:flex-initial bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-4 py-2.5 rounded-xl flex items-center justify-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Details & Invoice</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyOrdersPage;
