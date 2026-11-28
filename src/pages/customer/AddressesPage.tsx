import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Plus, Trash2, CheckCircle2, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { addressSchema } from '../../utils/validation';

export const AddressesPage = () => {
  const { currentUser, addresses, addAddress, deleteAddress, setDefaultAddress } = useAuth();
  const toast = useToast();

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    label: 'Home',
    fullName: currentUser?.name || '',
    phone: currentUser?.phone || '',
    houseNo: '',
    street: '',
    area: 'Durga Nagar, Bairamalguda',
    city: 'Hyderabad',
    state: 'Telangana',
    pincode: '500079',
    isDefault: true,
  });

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-5 pb-24">
        <Lock className="w-12 h-12 text-emerald-600 mx-auto" />
        <h1 className="text-2xl font-black text-slate-900">Sign In to Manage Addresses</h1>
        <Link to="/login" state={{ from: '/addresses' }} className="inline-block bg-emerald-600 text-white font-bold text-xs px-6 py-3 rounded-xl">
          Login Now
        </Link>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = addressSchema.safeParse(formData);
    if (!parsed.success) {
      toast?.error(parsed.error.errors[0]?.message || 'Invalid address');
      return;
    }
    await addAddress({ ...parsed.data, isDefault: formData.isDefault });
    setShowForm(false);
    toast?.success('Delivery address saved!');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Saved Delivery Addresses</h1>
          <p className="text-xs text-slate-500">Manage multiple addresses and set your default delivery location</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-4 py-2.5 rounded-xl flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Close Form' : 'Add New Address'}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Address Label</label>
              <select
                value={formData.label}
                onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
              >
                <option value="Home">Home</option>
                <option value="Work">Work</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Mobile *</label>
              <input
                type="tel"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">House / Flat No *</label>
              <input
                type="text"
                required
                value={formData.houseNo}
                onChange={(e) => setFormData({ ...formData, houseNo: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Street / Road *</label>
              <input
                type="text"
                required
                value={formData.street}
                onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              required
              placeholder="Area"
              value={formData.area}
              onChange={(e) => setFormData({ ...formData, area: e.target.value })}
              className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
            <input
              type="text"
              required
              placeholder="City"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
            <input
              type="text"
              required
              placeholder="State"
              value={formData.state}
              onChange={(e) => setFormData({ ...formData, state: e.target.value })}
              className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
            <input
              type="text"
              required
              maxLength={6}
              placeholder="Pincode"
              value={formData.pincode}
              onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
              className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <label className="flex items-center gap-2 font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={formData.isDefault}
              onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
              className="rounded text-emerald-600"
            />
            <span>Make this my default delivery address</span>
          </label>

          <button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-6 py-2.5 rounded-xl">
            Save Address
          </button>
        </form>
      )}

      {addresses.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-xs text-slate-500">
          No saved addresses yet. Add your home or work address for 1-click checkout.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr: any) => (
            <div
              key={addr.id}
              className={`bg-white p-5 rounded-3xl border-2 space-y-2 text-xs ${
                addr.isDefault ? 'border-emerald-500 bg-emerald-50/20' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="bg-slate-100 text-slate-800 font-black px-2.5 py-0.5 rounded uppercase text-[10px]">
                  {addr.label}
                </span>
                {addr.isDefault ? (
                  <span className="text-emerald-700 font-extrabold flex items-center gap-1 text-[11px]">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Default Address
                  </span>
                ) : (
                  <button
                    onClick={() => setDefaultAddress(addr.id)}
                    className="text-emerald-700 font-bold hover:underline text-[11px]"
                  >
                    Set as Default
                  </button>
                )}
              </div>
              <p className="font-extrabold text-slate-900 text-sm">{addr.fullName}</p>
              <p className="text-slate-600 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  {addr.houseNo}, {addr.street}, {addr.area}, {addr.city}, {addr.state} - {addr.pincode}
                </span>
              </p>
              <p className="text-slate-600 font-semibold">Phone: {addr.phone}</p>
              <div className="pt-2 border-t border-slate-100 flex justify-end">
                <button
                  onClick={() => deleteAddress(addr.id)}
                  className="text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AddressesPage;
