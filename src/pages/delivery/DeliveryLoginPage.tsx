import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Truck, Lock, Mail, AlertCircle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const DeliveryLoginPage = () => {
  const [email, setEmail] = useState('delivery@ashwathfresh.com');
  const [password, setPassword] = useState('delivery123');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const { deliveryLogin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      await deliveryLogin(email, password);
      toast?.success('Logged in to Delivery Partner Portal');
      navigate('/delivery/dashboard');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Invalid Delivery Partner credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-emerald-950 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl space-y-6">
        <Link to="/" className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-emerald-700">
          <ArrowLeft className="w-3.5 h-3.5" /> Storefront
        </Link>

        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-emerald-600 text-white rounded-2xl flex items-center justify-center mx-auto shadow-lg">
            <Truck className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-slate-900">Delivery Partner Login</h1>
          <p className="text-xs text-slate-500">ASHWATH Fresh Rider App • Live GPS & Order Delivery</p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Partner Email</label>
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 focus:outline-none"
              />
              <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Password</label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-emerald-500 focus:outline-none"
              />
              <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-wider rounded-xl shadow-md"
          >
            {loading ? 'Signing In...' : 'Sign In as Delivery Partner'}
          </button>
        </form>

        <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-2xl text-[11px] text-emerald-900 space-y-1">
          <span className="font-extrabold block">Demo Rider Credentials:</span>
          <p>Email: <code className="bg-white px-1.5 py-0.5 rounded font-bold">delivery@ashwathfresh.com</code></p>
          <p>Password: <code className="bg-white px-1.5 py-0.5 rounded font-bold">delivery123</code></p>
        </div>
      </div>
    </div>
  );
};

export default DeliveryLoginPage;
