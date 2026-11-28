import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Save,
  LogOut,
  Upload,
  MapPin,
  Heart,
  Package,
  KeyRound,
  Lock,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { uploadImage } from '../../firebase/storageService';

export const ProfilePage = () => {
  const { currentUser, updateProfileData, resetPassword, logout, addresses, wishlist } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(currentUser?.name || currentUser?.displayName || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [photoURL, setPhotoURL] = useState(currentUser?.photoURL || '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-5 pb-24">
        <Lock className="w-12 h-12 text-emerald-600 mx-auto" />
        <h1 className="text-2xl font-black text-slate-900">Login to View Profile</h1>
        <Link to="/login" state={{ from: '/profile' }} className="inline-block bg-emerald-600 text-white font-bold text-xs px-6 py-3 rounded-xl">
          Login Now
        </Link>
      </div>
    );
  }

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImage(file, `avatars/${currentUser.uid}`);
      setPhotoURL(url);
      await updateProfileData({ photoURL: url });
      toast?.success('Profile photo updated!');
    } catch {
      toast?.error('Failed to upload profile photo.');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfileData({ name, phone, photoURL });
      toast?.success('Profile updated successfully!');
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async () => {
    if (!currentUser.email) {
      toast?.warning('No email linked to this account.');
      return;
    }
    try {
      const res = await resetPassword(currentUser.email);
      toast?.info(res.message);
    } catch (err) {
      toast?.error(err.message || 'Could not send reset email.');
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6 pb-24">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row items-center gap-5 border-b border-slate-100 pb-6">
          <div className="relative">
            {photoURL ? (
              <img src={photoURL} alt={name} className="w-20 h-20 rounded-2xl object-cover border border-slate-200" />
            ) : (
              <div className="w-20 h-20 bg-emerald-600 text-white rounded-2xl flex items-center justify-center font-black text-3xl">
                {(name || currentUser.email || 'C').charAt(0).toUpperCase()}
              </div>
            )}
            <label className="absolute -bottom-2 -right-2 bg-slate-900 text-white p-1.5 rounded-xl cursor-pointer shadow-md hover:bg-emerald-700">
              <Upload className="w-3.5 h-3.5" />
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
          </div>
          <div className="text-center sm:text-left">
            <h1 className="text-2xl font-black text-slate-900">{name || 'Customer Account'}</h1>
            <p className="text-xs text-slate-500">{currentUser.email || currentUser.phone}</p>
            {uploading && <span className="text-[11px] text-emerald-600 font-bold">Uploading photo...</span>}
          </div>
        </div>

        {/* Quick Links Grid */}
        <div className="grid grid-cols-3 gap-3 text-center text-xs">
          <Link to="/orders" className="bg-slate-50 hover:bg-emerald-50 p-3.5 rounded-2xl border border-slate-200/70 space-y-1">
            <Package className="w-5 h-5 text-emerald-600 mx-auto" />
            <span className="font-bold text-slate-900 block">My Orders</span>
          </Link>
          <Link to="/addresses" className="bg-slate-50 hover:bg-emerald-50 p-3.5 rounded-2xl border border-slate-200/70 space-y-1">
            <MapPin className="w-5 h-5 text-emerald-600 mx-auto" />
            <span className="font-bold text-slate-900 block">Addresses ({addresses.length})</span>
          </Link>
          <Link to="/wishlist" className="bg-slate-50 hover:bg-rose-50 p-3.5 rounded-2xl border border-slate-200/70 space-y-1">
            <Heart className="w-5 h-5 text-rose-500 mx-auto" />
            <span className="font-bold text-slate-900 block">Wishlist ({wishlist.length})</span>
          </Link>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Mobile Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Email</label>
            <input
              type="email"
              disabled
              value={currentUser.email || 'Phone OTP Account'}
              className="w-full px-4 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 cursor-not-allowed"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold uppercase tracking-wider rounded-xl shadow-sm flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Profile'}</span>
            </button>

            <button
              type="button"
              onClick={handleResetPassword}
              className="py-3 px-5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" />
              <span>Reset Password</span>
            </button>
          </div>
        </form>

        <div className="pt-4 border-t border-slate-100">
          <button
            onClick={logout}
            className="w-full py-3 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout Account</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
