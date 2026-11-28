import React from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingBag,
  Clock,
  Layers,
  ArrowRight,
  TrendingUp,
  Award,
  AlertTriangle,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { useData } from '../../context/DataContext';
import AdminHeader from '../../components/admin/AdminHeader';
import { formatCurrency, formatDate, getOrderStatusColor } from '../../utils/formatters';

export const AdminDashboardPage = () => {
  const { products, orders, calculateSalesAnalytics } = useData();

  const todayAnalytics = calculateSalesAnalytics('today');
  const allAnalytics = calculateSalesAnalytics('all');

  const pendingOrders = orders.filter((o) => ['Pending', 'Payment Processing', 'Confirmed', 'Accepted'].includes(o.orderStatus));
  const deliveredOrders = orders.filter((o) => o.orderStatus === 'Delivered');
  const cancelledOrders = orders.filter((o) => ['Cancelled', 'Refund Initiated', 'Refunded'].includes(o.orderStatus));
  const lowStockProducts = products.filter((p) => Number(p.stock) < 10);

  const customerPhones = new Set(orders.map((o) => o.phone).filter(Boolean));
  const totalCustomersCount = customerPhones.size || orders.length;

  // Compute Best-Selling Products from real orders
  const salesCountMap = {};
  orders
    .filter((o) => o.orderStatus !== 'Cancelled')
    .forEach((o) => {
      (o.items || []).forEach((item) => {
        const key = item.name;
        if (!salesCountMap[key]) {
          salesCountMap[key] = { name: item.name, qty: 0, revenue: 0 };
        }
        salesCountMap[key].qty += Number(item.quantity || 1);
        salesCountMap[key].revenue += Number(item.price || 0) * Number(item.quantity || 1);
      });
    });
  const bestSelling = Object.values(salesCountMap)
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  // Build chart data by date
  const chartMap = {};
  orders
    .filter((o) => o.orderStatus !== 'Cancelled')
    .forEach((o) => {
      const label = new Date(o.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      chartMap[label] = (chartMap[label] || 0) + Number(o.totalAmount || 0);
    });
  const chartData = Object.entries(chartMap)
    .map(([date, revenue]) => ({ date, revenue }))
    .reverse();

  return (
    <div className="space-y-6 pt-14 lg:pt-0">
      <AdminHeader
        title="Executive Admin Dashboard"
        subtitle="Real-time revenue, orders, inventory alerts & analytics from Firestore"
      />

      <div className="px-4 sm:px-6 space-y-6 pb-16">
        {/* Top Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-linear-to-br from-emerald-600 to-green-800 text-white p-5 rounded-3xl shadow-md space-y-1.5">
            <div className="flex justify-between items-center text-emerald-100">
              <span className="text-xs font-bold uppercase tracking-wider">Total Revenue</span>
              <IndianRupee className="w-5 h-5 text-amber-300" />
            </div>
            <h3 className="text-2xl sm:text-3xl font-black">{formatCurrency(allAnalytics.totalSales)}</h3>
            <p className="text-[11px] text-emerald-100">Today: {formatCurrency(todayAnalytics.totalSales)}</p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-1.5">
            <div className="flex justify-between items-center text-slate-500">
              <span className="text-xs font-bold uppercase tracking-wider">Total Orders</span>
              <ShoppingBag className="w-5 h-5 text-emerald-600" />
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900">{orders.length}</h3>
            <p className="text-[11px] text-slate-500">Today: {todayAnalytics.totalOrders} • Avg: ₹{allAnalytics.avgOrderValue}</p>
          </div>

          <div className="bg-amber-50/70 p-5 rounded-3xl border border-amber-200 shadow-xs space-y-1.5">
            <div className="flex justify-between items-center text-amber-700">
              <span className="text-xs font-bold uppercase tracking-wider">Active / Pending</span>
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-amber-900">{pendingOrders.length}</h3>
            <p className="text-[11px] text-amber-800">Completed: {deliveredOrders.length} • Cancelled: {cancelledOrders.length}</p>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-1.5">
            <div className="flex justify-between items-center text-slate-500">
              <span className="text-xs font-bold uppercase tracking-wider">Catalog & Customers</span>
              <Layers className="w-5 h-5 text-emerald-600" />
            </div>
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900">{products.length}</h3>
            <p className="text-[11px] text-slate-500">
              {lowStockProducts.length} Low Stock • {totalCustomersCount} Customers
            </p>
          </div>
        </div>

        {/* Analytics Chart + Best Selling */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" /> Revenue Analytics
              </h3>
              <Link to="/admin/sales" className="text-xs font-bold text-emerald-700 hover:underline">
                Full Sales Report →
              </Link>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData.length ? chartData : [{ date: 'Today', revenue: 0 }]}>
                  <defs>
                    <linearGradient id="dashRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#059669" stopOpacity={0.7} />
                      <stop offset="95%" stopColor="#059669" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip formatter={(val) => [`₹${val}`, 'Revenue']} />
                  <Area type="monotone" dataKey="revenue" stroke="#059669" strokeWidth={2.5} fill="url(#dashRev)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" /> Best-Selling Products
            </h3>
            {bestSelling.length === 0 ? (
              <p className="text-xs text-slate-400">No sales recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {bestSelling.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs p-2.5 bg-slate-50 rounded-xl">
                    <div>
                      <span className="font-bold text-slate-900 block">{item.name}</span>
                      <span className="text-[11px] text-slate-500">{item.qty} units sold</span>
                    </div>
                    <span className="font-black text-emerald-700">{formatCurrency(item.revenue)}</span>
                  </div>
                ))}
              </div>
            )}

            {lowStockProducts.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <span className="text-[11px] font-extrabold text-amber-700 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Low Stock Alerts ({lowStockProducts.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {lowStockProducts.slice(0, 5).map((p) => (
                    <span key={p.id} className="text-[10px] font-bold bg-amber-50 text-amber-900 px-2 py-0.5 rounded border border-amber-200">
                      {p.name}: {p.stock} left
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Recent Orders Table */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
            <h3 className="text-base font-extrabold text-slate-900">Recent Customer Orders</h3>
            <Link to="/admin/orders" className="text-xs font-bold text-emerald-700 hover:underline flex items-center">
              Manage All ({orders.length}) <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-3">Order ID</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Payment</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.slice(0, 6).map((o) => (
                  <tr key={o.orderId || o.id} className="hover:bg-slate-50">
                    <td className="p-3 font-mono font-bold text-slate-900">{o.orderId || o.id}</td>
                    <td className="p-3 font-semibold text-slate-800">{o.customerName}</td>
                    <td className="p-3 text-slate-500">{formatDate(o.createdAt)}</td>
                    <td className="p-3 font-bold text-slate-900">{formatCurrency(o.totalAmount)}</td>
                    <td className="p-3">
                      <span className="bg-slate-100 text-slate-800 font-bold px-2 py-0.5 rounded text-[10px]">
                        {o.paymentMethod} ({o.paymentStatus})
                      </span>
                    </td>
                    <td className="p-3">
                      <span className={`font-bold px-2.5 py-0.5 rounded-full text-[10px] border ${getOrderStatusColor(o.orderStatus)}`}>
                        {o.orderStatus}
                      </span>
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

export default AdminDashboardPage;
