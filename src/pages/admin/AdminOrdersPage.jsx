import React, { useState } from 'react';
import { Search, Eye, MapPin, X, Truck, RotateCcw } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { processAdminOrderRefund } from '../../services/paymentService';
import AdminHeader from '../../components/admin/AdminHeader';
import {
  ALL_ORDER_STATUSES,
  formatCurrency,
  formatDate,
  getOrderStatusColor,
  getPaymentStatusColor,
} from '../../utils/formatters';

export const AdminOrdersPage = () => {
  const { orders, deliveryPartners, updateOrderStatus, assignPartnerToOrder, refreshData } = useData();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      !search ||
      (o.orderId && o.orderId.toLowerCase().includes(search.toLowerCase())) ||
      (o.customerName && o.customerName.toLowerCase().includes(search.toLowerCase())) ||
      (o.phone && o.phone.includes(search));

    const matchesStatus = statusFilter === 'All' || o.orderStatus === statusFilter;
    const matchesDate =
      !dateFilter || new Date(o.createdAt).toISOString().slice(0, 10) === dateFilter;

    return matchesSearch && matchesStatus && matchesDate;
  });

  const handleStatusChange = async (orderId, newStatus, currentPaymentStatus) => {
    const newPaymentStatus =
      newStatus === 'Delivered' ? 'Paid' : currentPaymentStatus || 'Pending';
    await updateOrderStatus(orderId, newStatus, newPaymentStatus);
    toast?.success(`Order ${orderId} updated to ${newStatus}`);
    if (selectedOrder && (selectedOrder.orderId || selectedOrder.id) === orderId) {
      setSelectedOrder((prev) => ({
        ...prev,
        orderStatus: newStatus,
        paymentStatus: newPaymentStatus,
      }));
    }
  };

  const handleAssignPartner = async (orderId, partnerId) => {
    const partner = deliveryPartners.find((p) => (p.uid || p.id) === partnerId);
    if (!partner) return;
    await assignPartnerToOrder(orderId, partner);
    toast?.success(`Assigned ${partner.name} to order ${orderId}`);
  };

  const handleRefund = async (order) => {
    if (!window.confirm(`Initiate refund of ₹${order.totalAmount} for order ${order.orderId}?`)) return;
    try {
      await processAdminOrderRefund(order.orderId || order.id, order.totalAmount);
      await refreshData();
      toast?.success('Refund initiated!');
      setSelectedOrder(null);
    } catch (err) {
      toast?.error(err.message || 'Refund failed.');
    }
  };

  return (
    <div className="space-y-6 pt-14 lg:pt-0">
      <AdminHeader
        title="Order Management & Dispatch"
        subtitle="Filter orders, assign delivery partners, manage lifecycle & process refunds"
      />

      <div className="px-4 sm:px-6 space-y-6 pb-16">
        <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <input
                type="text"
                placeholder="Search Order ID, Customer, Phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-emerald-500 focus:outline-none"
              />
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold"
              />
              {dateFilter && (
                <button
                  onClick={() => setDateFilter('')}
                  className="text-xs font-bold text-rose-600"
                >
                  Clear Date
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setStatusFilter('All')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${
                statusFilter === 'All' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              All ({orders.length})
            </button>
            {ALL_ORDER_STATUSES.map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${
                  statusFilter === st ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {st} ({orders.filter((o) => o.orderStatus === st).length})
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-100">
                <tr>
                  <th className="p-3">Order ID</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Payment</th>
                  <th className="p-3">Delivery Partner</th>
                  <th className="p-3">Order Status</th>
                  <th className="p-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => {
                  const oid = order.orderId || order.id;
                  return (
                    <tr key={oid} className="hover:bg-slate-50">
                      <td className="p-3">
                        <span className="font-mono font-bold text-slate-900 block">{oid}</span>
                        <span className="text-[10px] text-slate-400">{formatDate(order.createdAt)}</span>
                      </td>
                      <td className="p-3">
                        <span className="font-bold text-slate-800 block">{order.customerName}</span>
                        <span className="text-[11px] text-slate-500">{order.phone}</span>
                      </td>
                      <td className="p-3 font-extrabold text-emerald-700">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="p-3">
                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${getPaymentStatusColor(order.paymentStatus)}`}>
                          {order.paymentMethod}: {order.paymentStatus}
                        </span>
                      </td>
                      <td className="p-3">
                        <select
                          value={order.deliveryPartnerId || ''}
                          onChange={(e) => handleAssignPartner(oid, e.target.value)}
                          className="text-[11px] font-bold bg-slate-50 border border-slate-200 rounded-lg px-2 py-1"
                        >
                          <option value="">Unassigned</option>
                          {deliveryPartners.map((p) => (
                            <option key={p.id} value={p.uid || p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-3">
                        <select
                          value={order.orderStatus || 'Pending'}
                          onChange={(e) => handleStatusChange(oid, e.target.value, order.paymentStatus)}
                          className={`text-[11px] font-extrabold rounded-lg px-2 py-1 border ${getOrderStatusColor(order.orderStatus)}`}
                        >
                          {ALL_ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="p-1.5 bg-slate-100 hover:bg-emerald-100 text-slate-700 rounded-lg"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto text-xs">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Order #{selectedOrder.orderId || selectedOrder.id}
                </h3>
                <span className="text-slate-500">{formatDate(selectedOrder.createdAt)}</span>
              </div>
              <button onClick={() => setSelectedOrder(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl space-y-1">
              <p><strong>Customer:</strong> {selectedOrder.customerName} ({selectedOrder.phone})</p>
              <p><strong>Payment:</strong> {selectedOrder.paymentMethod} — {selectedOrder.paymentStatus}</p>
              {selectedOrder.razorpayPaymentId && (
                <p className="font-mono text-[11px]"><strong>Payment ID:</strong> {selectedOrder.razorpayPaymentId}</p>
              )}
              {selectedOrder.deliveryPartnerName && (
                <p className="flex items-center gap-1 pt-1 text-emerald-700 font-bold">
                  <Truck className="w-3.5 h-3.5" /> Rider: {selectedOrder.deliveryPartnerName}
                </p>
              )}
            </div>

            {selectedOrder.deliveryAddress && (
              <div className="bg-slate-50 p-4 rounded-2xl space-y-1">
                <span className="font-bold text-slate-900 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Delivery Address
                </span>
                <p>
                  {selectedOrder.deliveryAddress.houseNo}, {selectedOrder.deliveryAddress.street},{' '}
                  {selectedOrder.deliveryAddress.area}, {selectedOrder.deliveryAddress.city} -{' '}
                  {selectedOrder.deliveryAddress.pincode}
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              {(selectedOrder.items || []).map((item, idx) => (
                <div key={idx} className="flex justify-between py-1 border-b border-slate-50">
                  <span className="font-bold">{item.name} ({item.quantity} × {item.unit})</span>
                  <span className="font-bold">{formatCurrency(item.price * item.quantity)}</span>
                </div>
              ))}
              <div className="flex justify-between font-black text-sm pt-2">
                <span>Total</span>
                <span className="text-emerald-700">{formatCurrency(selectedOrder.totalAmount)}</span>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-slate-100">
              {selectedOrder.paymentStatus === 'Paid' && selectedOrder.paymentMethod !== 'COD' ? (
                <button
                  onClick={() => handleRefund(selectedOrder)}
                  className="bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 font-bold px-4 py-2 rounded-xl flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Issue Refund
                </button>
              ) : (
                <div />
              )}
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-6 py-2.5 bg-slate-900 text-white font-bold rounded-xl"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrdersPage;
