import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import ProductCard from '../../components/product/ProductCard';

export const WishlistPage = () => {
  const { wishlist } = useAuth();
  const { products } = useData();

  const savedProducts = products.filter((p) => wishlist.includes(p.id) && p.active);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-24">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900">My Wishlist</h1>
          <p className="text-xs text-slate-500">Your saved fresh fruits & special products ({savedProducts.length})</p>
        </div>
        <Link to="/shop" className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1">
          <span>Browse More</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {savedProducts.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 max-w-md mx-auto space-y-4">
          <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto">
            <Heart className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-black text-slate-900">Your Wishlist is Empty</h2>
          <p className="text-xs text-slate-500">
            Tap the heart icon on any fruit card to save your favorites here.
          </p>
          <Link to="/shop" className="inline-block bg-emerald-600 text-white text-xs font-bold px-6 py-2.5 rounded-xl">
            Explore Fresh Fruits
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};

export default WishlistPage;
