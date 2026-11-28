import React, { useState } from 'react';
import { CheckCircle2, XCircle, Banknote, RotateCcw } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { processAdminOrderRefund } from '../../services/paymentService';
import AdminHeader from '../../components/admin/AdminHeader';
import { formatCurrency, formatDate, getPaymentStatusColor } from '../../utils/formatters';

export const AdminPaymentsPage = () => {
  const { orders, payments, refreshData } = useData();
  const toast = useToast();
  const [filter, setFilter] = useState('All');

  // Combine order payment metadata with payment logs
  const records =
    payments.length > 0
      ? payments
      : orders.map((o) => ({
          id: o.razorpayOrderId || `PAY-${o.orderId || o.id}`,
          orderId: o.orderId || o.id,
          customerName: o.customerName,
          amount: o.totalAmount,
          paymentMethod: o.paymentMethod,
          paymentStatus: o.paymentStatus,
          razorpayPaymentId: o.razorpayPaymentId,
          createdAt: o.createdAt,
        }));

  const filtered = records.filter((r) => {
    if (filter === 'All') return true;
    if (filter === 'COD') return r.paymentMethod === 'COD';
    return r.paymentStatus === filter;
  });

  const paidTotal = records
    .filter((r) => r.paymentStatus === 'Paid')
    .reduce((s, r) => s + Number(r.amount || 0), 0);
  const pendingCodTotal = records
    .filter((r) => r.paymentMethod === 'COD' && r.paymentStatus === 'Pending')
    .reduce((s, r) => s + Number(r.amount || 0), 0);
  const failedCount = records.filter((r) => r.paymentStatus === 'Failed').length;
  const refundedCount = records.filter((r) =>
    ['Refund Initiated', 'Refunded'].includes(r.paymentStatus)
  ).length;

  const handleRefund = async (orderId: string, amount: number) => {
    if (!window.confirm(`Process refund of ₹${amount} for order ${orderId}?`)) return;
    try {
      await processAdminOrderRefund(orderId, amount);
      await refreshData();
      toast?.success(`Refund initiated for ${orderId}`);
    } catch (err: any) {
      toast?.error(err.message || 'Refund failed.');
    }
  };

  return (
    <div className="space-y-6 pt-14 lg:pt-0">
      <AdminHeader
        title="Payments & Transactions"
        subtitle="Monitor Razorpay online payments, COD collections, failed attempts & refunds"
      />

      <div className="px-4 sm:px-6 space-y-6 pb-16">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-emerald-700 text-white p-5 rounded-3xl shadow-md space-y-1">
            <span className="text-[11px] font-bold uppercase text-emerald-200 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Settled / Paid
            </span>
            <p className="text-2xl font-black">{formatCurrency(paidTotal)}</p>
          </div>
          <div className="bg-white p-5 rounded-3xl border border-slate-200 space-y-1">
            <span className="text-[11px] font-bold uppercase text-amber-700 flex items-center gap-1.5">
              <Banknote className="w-4 h-4" /> Pending COD
            </span>
            <p className="text-2xl font-black text-slate-900">{formatCurrency(pendingCodTotal)}</p>
          </div>
          <div className="bg-white p-5 rounded-3xl border border-slate-200 space-y-1">
            <span className="text-[11px] font-bold uppercase text-rose-600 flex items-center gap-1.5">
              <XCircle className="w-4 h-4" /> Failed Attempts
            </span>
            <p className="text-2xl font-black text-rose-700">{failedCount}</p>
          </div>
          <div className="bg-white p-5 rounded-3xl border border-slate-200 space-y-1">
            <span className="text-[11px] font-bold uppercase text-orange-600 flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4" /> Refunds
            </span>
            <p className="text-2xl font-black text-orange-700">{refundedCount}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-200/80 flex flex-wrap gap-2">
          {['All', 'Paid', 'Pending', 'Failed', 'COD', 'Refund Initiated', 'Refunded'].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-4 py-2 rounded-full text-xs font-bold ${
                filter === tab ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase border-b border-slate-100">
                <tr>
                  <th className="p-3">Transaction / Ref</th>
                  <th className="p-3">Order ID</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Method</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Date</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((rec: any) => (
                  <tr key={rec.id} className="hover:bg-slate-50">
                    <td className="p-3 font-mono text-[11px] text-slate-700">
                      {rec.razorpayPaymentId || rec.id}
                    </td>
                    <td className="p-3 font-mono font-bold text-slate-900">{rec.orderId}</td>
                    <td className="p-3 font-semibold text-slate-800">{rec.customerName || 'Customer'}</td>
                    <td className="p-3 font-bold">{rec.paymentMethod}</td>
                    <td className="p-3 font-black text-emerald-700">{formatCurrency(rec.amount)}</td>
                    <td className="p-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${getPaymentStatusColor(rec.paymentStatus)}`}>
                        {rec.paymentStatus}
                      </span>
                    </td>
                    <td className="p-3 text-slate-500">{formatDate(rec.createdAt)}</td>
                    <td className="p-3 text-right">
                      {rec.paymentStatus === 'Paid' && rec.paymentMethod !== 'COD' && (
                        <button
                          onClick={() => handleRefund(rec.orderId, rec.amount)}
                          className="text-xs font-bold text-orange-700 hover:underline"
                        >
                          Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPaymentsPage;
