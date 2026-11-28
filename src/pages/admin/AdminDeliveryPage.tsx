import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Truck, Plus, Phone, Star, Navigation, X } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { deliveryPartnerSchema } from '../../utils/validation';
import AdminHeader from '../../components/admin/AdminHeader';

export const AdminDeliveryPage = () => {
  const { deliveryPartners, orders, addOrUpdatePartner, assignPartnerToOrder } = useData();
  const toast = useToast();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    vehicleType: 'Electric Scooter',
    vehicleNumber: '',
  });

  const activeOrders = orders.filter(
    (o) => !['Delivered', 'Cancelled', 'Refunded'].includes(o.orderStatus)
  );

  const handleAddPartner = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = deliveryPartnerSchema.safeParse(formData);
    if (!parsed.success) {
      toast?.error(parsed.error.errors[0]?.message || 'Invalid partner details');
      return;
    }
    await addOrUpdatePartner(parsed.data);
    toast?.success(`Added delivery partner ${parsed.data.name}`);
    setIsModalOpen(false);
    setFormData({ name: '', phone: '', email: '', vehicleType: 'Electric Scooter', vehicleNumber: '' });
  };

  return (
    <div className="space-y-6 pt-14 lg:pt-0">
      <AdminHeader
        title="Delivery Fleet & Live Monitoring"
        subtitle="Manage delivery partners, assign active orders & inspect live tracking"
      />

      <div className="px-4 sm:px-6 space-y-6 pb-16">
        <div className="bg-white p-4 rounded-3xl border border-slate-200/80 flex justify-between items-center">
          <span className="text-xs font-bold text-slate-600">
            Registered Riders: {deliveryPartners.length} • Active Deliveries: {activeOrders.length}
          </span>
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-2xl flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Delivery Partner
          </button>
        </div>

        {/* Partners Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {deliveryPartners.map((p: any) => (
            <div key={p.id} className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center font-black">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">{p.name}</h3>
                    <p className="text-[11px] text-slate-500">{p.vehicleType} • {p.vehicleNumber}</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-600">
                  <Star className="w-3.5 h-3.5 fill-amber-400" /> {p.rating || 5.0}
                </span>
              </div>

              <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-3 rounded-2xl">
                <p className="flex items-center gap-1.5 font-semibold">
                  <Phone className="w-3.5 h-3.5 text-emerald-600" /> {p.phone}
                </p>
                <p>Email: {p.email}</p>
                <p>Completed Deliveries: <strong>{p.totalDeliveries || 0}</strong></p>
              </div>
            </div>
          ))}
        </div>

        {/* Active Deliveries Monitor */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <h3 className="text-base font-black text-slate-900 border-b border-slate-100 pb-3">
            Active Delivery Queue ({activeOrders.length})
          </h3>
          <div className="space-y-3">
            {activeOrders.map((order) => {
              const oid = order.orderId || order.id;
              return (
                <div
                  key={oid}
                  className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <span className="font-mono font-black text-slate-900">{oid}</span>
                    <span className="text-slate-600 ml-2 font-semibold">{order.customerName}</span>
                    <p className="text-[11px] text-slate-500">
                      Status: <strong>{order.orderStatus}</strong> • Area: {order.deliveryAddress?.area}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={order.deliveryPartnerId || ''}
                      onChange={async (e) => {
                        const p = deliveryPartners.find((dp: any) => (dp.uid || dp.id) === e.target.value);
                        if (p) {
                          await assignPartnerToOrder(oid, p);
                          toast?.success(`Assigned ${p.name} to ${oid}`);
                        }
                      }}
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold"
                    >
                      <option value="">Assign Rider...</option>
                      {deliveryPartners.map((p: any) => (
                        <option key={p.id} value={p.uid || p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>

                    <Link
                      to={`/track/${oid}`}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl flex items-center gap-1"
                    >
                      <Navigation className="w-3.5 h-3.5" /> Live Map
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="text-base font-black text-slate-900">Add Delivery Partner</h3>
              <button onClick={() => setIsModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleAddPartner} className="space-y-3 text-xs">
              <input
                type="text"
                required
                placeholder="Full Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-50 border rounded-xl"
              />
              <input
                type="tel"
                required
                placeholder="10-Digit Phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-50 border rounded-xl"
              />
              <input
                type="email"
                required
                placeholder="Email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-50 border rounded-xl"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Vehicle Type"
                  value={formData.vehicleType}
                  onChange={(e) => setFormData({ ...formData, vehicleType: e.target.value })}
                  className="px-3 py-2.5 bg-slate-50 border rounded-xl"
                />
                <input
                  type="text"
                  required
                  placeholder="Vehicle Number"
                  value={formData.vehicleNumber}
                  onChange={(e) => setFormData({ ...formData, vehicleNumber: e.target.value })}
                  className="px-3 py-2.5 bg-slate-50 border rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border rounded-xl font-bold">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-emerald-600 text-white font-extrabold rounded-xl">
                  Save Partner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDeliveryPage;
