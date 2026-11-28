import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const DeliveryHistoryPage = () => {
  const { currentUser, isAdmin } = useAuth();
  const { orders } = useData();

  const history = orders.filter(
    (o) =>
      (isAdmin ||
        o.deliveryPartnerId === currentUser?.uid ||
        o.deliveryPartnerName === currentUser?.name) &&
      ['Delivered', 'Cancelled', 'Refunded'].includes(o.orderStatus)
  );

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900">Delivery History</h1>
        <p className="text-xs text-slate-500">Past completed & closed deliveries ({history.length})</p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
        {history.length === 0 ? (
          <p className="p-10 text-center text-xs text-slate-500">No completed deliveries yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase border-b border-slate-100">
                <tr>
                  <th className="p-3">Order ID</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Area</th>
                  <th className="p-3">Payment</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((o) => (
                  <tr key={o.orderId || o.id} className="hover:bg-slate-50">
                    <td className="p-3 font-mono font-bold text-slate-900">{o.orderId || o.id}</td>
                    <td className="p-3 font-semibold text-slate-800">{o.customerName}</td>
                    <td className="p-3 text-slate-500">{o.deliveryAddress?.area || 'Hyderabad'}</td>
                    <td className="p-3 font-bold text-slate-700">{o.paymentMethod}</td>
                    <td className="p-3 font-extrabold text-emerald-700">{formatCurrency(o.totalAmount)}</td>
                    <td className="p-3">
                      {o.orderStatus === 'Delivered' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-extrabold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Delivered
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-600 font-bold">
                          <XCircle className="w-3.5 h-3.5" /> {o.orderStatus}
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-slate-500">{formatDate(o.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default DeliveryHistoryPage;
