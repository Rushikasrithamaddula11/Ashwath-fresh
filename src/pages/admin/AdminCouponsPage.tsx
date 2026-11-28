import React, { useState } from 'react';
import { Plus, Tag, Trash2, Edit3, X } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { couponSchema } from '../../utils/validation';
import AdminHeader from '../../components/admin/AdminHeader';
import { formatCurrency } from '../../utils/formatters';

export const AdminCouponsPage = () => {
  const { coupons, addOrUpdateCoupon, deleteCoupon } = useData();
  const toast = useToast();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    id: '',
    code: '',
    title: '',
    description: '',
    type: 'percentage',
    value: '10',
    minCartValue: '200',
    maxDiscount: '100',
    expiresAt: '2028-12-31',
    usageLimit: '500',
    firstOrderOnly: false,
    active: true,
  });

  const handleOpenAdd = () => {
    setFormData({
      id: '',
      code: '',
      title: '',
      description: '',
      type: 'percentage',
      value: '10',
      minCartValue: '200',
      maxDiscount: '100',
      expiresAt: '2028-12-31',
      usageLimit: '500',
      firstOrderOnly: false,
      active: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: any) => {
    setFormData({
      ...c,
      value: String(c.value),
      minCartValue: String(c.minCartValue),
      maxDiscount: c.maxDiscount ? String(c.maxDiscount) : '',
      usageLimit: c.usageLimit ? String(c.usageLimit) : '',
      expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : '2028-12-31',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = couponSchema.safeParse(formData);
    if (!parsed.success) {
      toast?.error(parsed.error.errors[0]?.message || 'Invalid coupon fields');
      return;
    }

    await addOrUpdateCoupon({
      ...formData,
      ...parsed.data,
      expiresAt: new Date(formData.expiresAt).toISOString(),
    });
    toast?.success('Coupon saved!');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 pt-14 lg:pt-0">
      <AdminHeader
        title="Coupons & Promotional Offers"
        subtitle="Create percentage or flat discount codes with min cart value & expiration"
      />

      <div className="px-4 sm:px-6 space-y-6 pb-16">
        <div className="bg-white p-4 rounded-3xl border border-slate-200/80 flex justify-between items-center">
          <span className="text-xs font-bold text-slate-600">Active & Scheduled Coupons: {coupons.length}</span>
          <button
            onClick={handleOpenAdd}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-2xl flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Create Coupon
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {coupons.map((c: any) => (
            <div
              key={c.id}
              className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-900 font-black px-3 py-1 rounded-xl text-xs">
                    <Tag className="w-3.5 h-3.5" /> {c.code}
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900 mt-2">{c.title}</h3>
                </div>
                <span
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                    c.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {c.active ? 'Active' : 'Paused'}
                </span>
              </div>

              <p className="text-xs text-slate-500">{c.description}</p>

              <div className="bg-slate-50 p-3 rounded-2xl text-[11px] space-y-1 text-slate-700">
                <p>
                  <strong>Discount:</strong>{' '}
                  {c.type === 'percentage' ? `${c.value}% (Max ₹${c.maxDiscount || '∞'})` : formatCurrency(c.value)}
                </p>
                <p><strong>Min Cart:</strong> {formatCurrency(c.minCartValue)}</p>
                <p><strong>Used:</strong> {c.usedCount || 0} / {c.usageLimit || '∞'}</p>
                {c.firstOrderOnly && <p className="text-emerald-700 font-bold">First-Order Exclusive</p>}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => handleOpenEdit(c)}
                  className="p-1.5 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => deleteCoupon(c.id)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2">
              <h3 className="text-base font-black text-slate-900">
                {formData.id ? 'Edit Coupon' : 'Create Promo Coupon'}
              </h3>
              <button onClick={() => setIsModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Coupon Code *</label>
                  <input
                    type="text"
                    required
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    placeholder="FRESH15"
                    className="w-full px-3 py-2 bg-slate-50 border rounded-xl font-black uppercase"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Type *</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border rounded-xl font-bold"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Description</label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border rounded-xl"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-bold mb-1">Value *</label>
                  <input
                    type="number"
                    required
                    value={formData.value}
                    onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Min Cart (₹)</label>
                  <input
                    type="number"
                    required
                    value={formData.minCartValue}
                    onChange={(e) => setFormData({ ...formData, minCartValue: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Max Disc (₹)</label>
                  <input
                    type="number"
                    value={formData.maxDiscount}
                    onChange={(e) => setFormData({ ...formData, maxDiscount: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Expires On *</label>
                  <input
                    type="date"
                    required
                    value={formData.expiresAt}
                    onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Usage Limit</label>
                  <input
                    type="number"
                    value={formData.usageLimit}
                    onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border rounded-xl"
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-1">
                <label className="flex items-center gap-1.5 font-bold">
                  <input
                    type="checkbox"
                    checked={formData.firstOrderOnly}
                    onChange={(e) => setFormData({ ...formData, firstOrderOnly: e.target.checked })}
                  />
                  <span>First Order Only</span>
                </label>
                <label className="flex items-center gap-1.5 font-bold">
                  <input
                    type="checkbox"
                    checked={formData.active}
                    onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  />
                  <span>Active</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 border rounded-xl font-bold">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-emerald-600 text-white font-extrabold rounded-xl">
                  Save Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCouponsPage;
