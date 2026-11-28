import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Phone,
  MapPin,
  Building,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Send,
  Truck,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { subscribeNewsletterService } from '../../firebase/storeService';
import BrandLogo from '../common/BrandLogo';

export const Footer = () => {
  const { settings, categories } = useData();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      await subscribeNewsletterService(email);
      toast?.success('Subscribed to ASHWATH Fresh seasonal fruit deals!');
      setEmail('');
    } catch {
      toast?.error('Could not subscribe right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-slate-900 text-slate-300 mt-auto border-t border-slate-800 pb-16 md:pb-0">
      {/* Store Guarantees Strip */}
      <div className="bg-emerald-900/60 border-b border-emerald-800/50 py-6 px-4">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="flex flex-col items-center space-y-1">
            <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">100% Fresh Fruits</span>
            <span className="text-[11px] text-emerald-200">Quality Checked Daily</span>
          </div>
          <div className="flex flex-col items-center space-y-1">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">Secure Payments</span>
            <span className="text-[11px] text-emerald-200">UPI, Cards, NetBanking & COD</span>
          </div>
          <div className="flex flex-col items-center space-y-1">
            <Truck className="w-6 h-6 text-emerald-400" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">Live GPS Tracking</span>
            <span className="text-[11px] text-emerald-200">Real-Time Rider Map</span>
          </div>
          <div className="flex flex-col items-center space-y-1">
            <Sparkles className="w-6 h-6 text-amber-400" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">Special Palakova</span>
            <span className="text-[11px] text-amber-200">₹130 / 250g Traditional Sweet</span>
          </div>
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand Column */}
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <BrandLogo
                src={settings.logoUrl}
                alt={settings.storeName || 'ASHWATH Fresh'}
                className="h-12 w-12 rounded-xl bg-white p-1"
              />
              <div>
                <h3 className="text-base font-black text-white tracking-tight">
                  {settings.storeName || 'ASHWATH FRESH'}
                </h3>
                <p className="text-[11px] text-emerald-400 font-semibold">
                  Fresh Fruits & Express Delivery
                </p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Your premium online fruit shop delivering farm-fresh apples, bananas, mangoes, imported fruits, juices, and authentic Tadakanapally Palakova.
            </p>

            {/* Newsletter Subscription */}
            <form onSubmit={handleSubscribe} className="space-y-2 pt-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-300 block">
                Get Seasonal Fruit Offers
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-400"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-extrabold text-white uppercase tracking-wider border-b border-slate-800 pb-2">
              Customer Links
            </h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/" className="hover:text-emerald-400">Home</Link></li>
              <li><Link to="/shop" className="hover:text-emerald-400">Shop All Fruits</Link></li>
              <li><Link to="/orders" className="hover:text-emerald-400">My Orders & Live Tracking</Link></li>
              <li><Link to="/wishlist" className="hover:text-emerald-400">Wishlist</Link></li>
              <li><Link to="/addresses" className="hover:text-emerald-400">Saved Addresses</Link></li>
              <li><Link to="/about" className="hover:text-emerald-400">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-emerald-400">Contact Us</Link></li>
            </ul>
          </div>

          {/* Categories */}
          <div className="space-y-3">
            <h4 className="text-xs font-extrabold text-white uppercase tracking-wider border-b border-slate-800 pb-2">
              Shop by Category
            </h4>
            <ul className="space-y-2 text-xs">
              {(categories || []).slice(0, 8).map((c) => (
                <li key={c.id}>
                  <Link
                    to={`/category/${c.slug}`}
                    className={`hover:text-emerald-400 ${
                      c.name === 'Special Products' ? 'text-amber-300 font-bold' : ''
                    }`}
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Portals */}
          <div className="space-y-3">
            <h4 className="text-xs font-extrabold text-white uppercase tracking-wider border-b border-slate-800 pb-2">
              Contact & Address
            </h4>
            <div className="space-y-2.5 text-xs text-slate-300">
              <div className="flex items-start space-x-2">
                <Phone className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Call / WhatsApp</span>
                  <a href={`tel:${settings.phone || '9346763478'}`} className="font-bold text-white hover:text-emerald-400">
                    {settings.phone || '9346763478'}
                  </a>
                </div>
              </div>
              <div className="flex items-start space-x-2">
                <MapPin className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Location</span>
                  <span>{settings.address?.originLocation || 'Tadakanapally, Kurnool'}</span>
                </div>
              </div>
              <div className="flex items-start space-x-2">
                <Building className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                <div>
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Store Address</span>
                  <p className="leading-relaxed text-[11px] text-slate-300">
                    {settings.address?.fullAddress ||
                      'Plot No. 32, H.No. 7-2-32/P, Road No. 5, Durga Nagar, Bairamalguda, Hyderabad – 500079'}
                  </p>
                </div>
              </div>
              <div className="pt-2 flex flex-wrap gap-2 text-[11px]">
                <Link to="/admin/login" className="px-2.5 py-1 bg-slate-800 rounded-lg hover:text-amber-300">
                  Admin Login
                </Link>
                <Link to="/delivery/login" className="px-2.5 py-1 bg-slate-800 rounded-lg hover:text-emerald-300">
                  Delivery Partner
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-3">
          <p>© {new Date().getFullYear()} ASHWATH Fresh. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
            <span className="bg-slate-800 px-2.5 py-1 rounded text-slate-300">UPI / GPay / PhonePe</span>
            <span className="bg-slate-800 px-2.5 py-1 rounded text-slate-300">Visa / Mastercard</span>
            <span className="bg-slate-800 px-2.5 py-1 rounded text-slate-300">NetBanking</span>
            <span className="bg-emerald-900/60 px-2.5 py-1 rounded text-emerald-300">Cash on Delivery</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
