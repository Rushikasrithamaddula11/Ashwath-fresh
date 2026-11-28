import React, { useState } from 'react';
import { Save, CheckCircle2 } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import AdminHeader from '../../components/admin/AdminHeader';

export const AdminSettingsPage = () => {
  const { settings, updateSettings } = useData();
  const toast = useToast();

  const [formData, setFormData] = useState({
    storeName: settings.storeName || 'ASHWATH Fresh',
    phone: settings.phone || '9346763478',
    minimumOrder: settings.minimumOrder || 200,
    deliveryCharge: settings.deliveryCharge ?? 25,
    freeDeliveryMinAmount: settings.freeDeliveryMinAmount ?? 300,
    codEnabled: settings.codEnabled !== undefined ? settings.codEnabled : true,
    razorpayEnabled: settings.razorpayEnabled !== undefined ? settings.razorpayEnabled : true,
    serviceablePincodesText: (settings.serviceablePincodes || ['500079']).join(', '),
    storeLat: settings.storeLat || 17.3457,
    storeLng: settings.storeLng || 78.5522,
    bannerMessage: settings.bannerMessage || '',
  });

  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const serviceablePincodes = formData.serviceablePincodesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    await updateSettings({
      ...settings,
      ...formData,
      minimumOrder: Math.max(200, Number(formData.minimumOrder)),
      deliveryCharge: Number(formData.deliveryCharge),
      freeDeliveryMinAmount: Number(formData.freeDeliveryMinAmount),
      storeLat: Number(formData.storeLat),
      storeLng: Number(formData.storeLng),
      serviceablePincodes,
    });
    setSaved(true);
    toast?.success('Store settings saved!');
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6 pt-14 lg:pt-0">
      <AdminHeader
        title="Store & Delivery Settings"
        subtitle="Configure minimum order, delivery fees, payment options, pincodes & GPS hub"
      />

      <div className="px-4 sm:px-6 space-y-6 max-w-3xl pb-16">
        {saved && (
          <div className="p-4 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-2xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Store settings updated!</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Store Name</label>
              <input
                type="text"
                required
                value={formData.storeName}
                onChange={(e) => setFormData({ ...formData, storeName: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Helpline Phone</label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Min Order (₹)</label>
              <input
                type="number"
                min={200}
                required
                value={formData.minimumOrder}
                onChange={(e) => setFormData({ ...formData, minimumOrder: Number(e.target.value) })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Delivery Fee (₹)</label>
              <input
                type="number"
                min={0}
                required
                value={formData.deliveryCharge}
                onChange={(e) => setFormData({ ...formData, deliveryCharge: Number(e.target.value) })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Free Delivery Above (₹)</label>
              <input
                type="number"
                min={0}
                required
                value={formData.freeDeliveryMinAmount}
                onChange={(e) => setFormData({ ...formData, freeDeliveryMinAmount: Number(e.target.value) })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Store Origin Latitude</label>
              <input
                type="number"
                step="any"
                value={formData.storeLat}
                onChange={(e) => setFormData({ ...formData, storeLat: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase mb-1">Store Origin Longitude</label>
              <input
                type="number"
                step="any"
                value={formData.storeLng}
                onChange={(e) => setFormData({ ...formData, storeLng: e.target.value })}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 uppercase mb-1">
              Serviceable Pincodes (comma separated)
            </label>
            <input
              type="text"
              value={formData.serviceablePincodesText}
              onChange={(e) => setFormData({ ...formData, serviceablePincodesText: e.target.value })}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 uppercase mb-1">Announcement Banner</label>
            <input
              type="text"
              value={formData.bannerMessage}
              onChange={(e) => setFormData({ ...formData, bannerMessage: e.target.value })}
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 font-bold text-slate-800">
              <input
                type="checkbox"
                checked={formData.razorpayEnabled}
                onChange={(e) => setFormData({ ...formData, razorpayEnabled: e.target.checked })}
              />
              <span>Enable Razorpay (UPI / Cards / NetBanking)</span>
            </label>
            <label className="flex items-center gap-2 font-bold text-slate-800">
              <input
                type="checkbox"
                checked={formData.codEnabled}
                onChange={(e) => setFormData({ ...formData, codEnabled: e.target.checked })}
              />
              <span>Enable Cash on Delivery (COD)</span>
            </label>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
            <strong className="block text-slate-900 mb-1">Registered Store Address</strong>
            <p className="text-slate-600">
              Location: Tadakanapally, Kurnool • Plot No. 32, H.No. 7-2-32/P, Road No. 5, Durga Nagar, Bairamalguda, Hyderabad – 500079
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-8 py-3 rounded-xl shadow-md flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>Save Settings</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminSettingsPage;
