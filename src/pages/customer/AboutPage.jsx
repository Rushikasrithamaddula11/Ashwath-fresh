import React from 'react';
import { PhoneCall, CheckCircle } from 'lucide-react';
import { useData } from '../../context/DataContext';

export const AboutPage = () => {
  const { settings } = useData();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12 pb-24">
      <div className="bg-linear-to-r from-emerald-800 to-green-700 text-white rounded-3xl p-8 sm:p-12 shadow-lg text-center space-y-4">
        <span className="bg-emerald-900/70 text-emerald-200 text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
          About ASHWATH Fresh
        </span>
        <h1 className="text-3xl sm:text-5xl font-black">Fresh Fruits, Hygienically Delivered</h1>
        <p className="text-emerald-100 text-xs sm:text-sm max-w-2xl mx-auto leading-relaxed">
          We are a fresh-first online fruit delivery store bringing quality-checked fruits, cold-pressed juices, dry fruits, and our signature Ashwath Fresh Palakova right to your doorstep.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        <div className="space-y-4">
          <h2 className="text-2xl font-black text-slate-900">Our Promise of Quality & Freshness</h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            At ASHWATH Fresh, every batch of apples, bananas, mangoes, citrus, and imported fruits is inspected for ripeness, sweetness, and hygiene before leaving our store.
          </p>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            We proudly serve customers from <strong>Tadakanapally, Kurnool</strong> and our store at{' '}
            <strong>{settings.address?.fullAddress}</strong>, offering real-time GPS delivery tracking and convenient UPI, Card, NetBanking, and Cash on Delivery options.
          </p>

          <div className="pt-2">
            <a
              href={`tel:${settings.phone || '9346763478'}`}
              className="inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs px-6 py-3 rounded-2xl shadow-md"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Call Helpline: {settings.phone || '9346763478'}</span>
            </a>
          </div>
        </div>

        <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200/80 space-y-4">
          <h3 className="text-base font-bold text-slate-900 border-b border-slate-200 pb-2">Why Customers Trust Us</h3>
          <div className="space-y-3 text-xs text-slate-700">
            <div className="flex items-start space-x-3">
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-slate-900">Handpicked Quality Inspection</strong>
                <span>Every fruit pack is sorted for peak freshness before dispatch.</span>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-slate-900">Flexible Payments (UPI, Cards & COD)</strong>
                <span>Pay seamlessly via Razorpay (UPI, GPay, PhonePe, Cards) or Cash on Delivery.</span>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-slate-900">Live GPS Rider Tracking</strong>
                <span>Follow your delivery partner live on Google Maps until doorstep arrival.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutPage;
