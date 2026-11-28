import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Zap,
  Plus,
  Minus,
  Heart,
  Star,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';

export const ProductCard = ({ product }) => {
  const { addToCart, updateQuantity, cartItems } = useCart();
  const { isInWishlist, toggleWishlist } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const isPalakova =
    product.name?.toLowerCase().includes('palakova') ||
    product.category === 'Special Products';
  const isOutOfStock = Number(product.stock) <= 0;
  const inWishlist = isInWishlist(product.id);

  const originalPrice = Number(product.originalPrice || product.price);
  const price = Number(product.price);
  const discountPercent =
    originalPrice > price
      ? Math.round(((originalPrice - price) / originalPrice) * 100)
      : Number(product.discountPercent || 0);

  const cartItem = cartItems.find(
    (item) => (item.productId || item.id) === product.id && item.unit === (product.unit || 'Kg')
  );
  const qtyInCart = cartItem?.quantity || 0;

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    addToCart(product, 1);
    toast?.success(`${product.name} added to cart`);
  };

  const handleUpdateQty = (e, nextQty) => {
    e.preventDefault();
    e.stopPropagation();
    if (nextQty > product.stock) {
      toast?.warning(`Only ${product.stock} left in stock`);
      return;
    }
    const key = cartItem?.cartKey || `${product.id}__${product.unit || 'Kg'}`;
    updateQuantity(key, nextQty);
  };

  const handleBuyNow = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    if (qtyInCart === 0) {
      addToCart(product, 1);
    }
    navigate('/cart');
  };

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const added = await toggleWishlist(product.id);
    toast?.info(added ? 'Saved to Wishlist' : 'Removed from Wishlist');
  };

  const detailUrl = `/product/${product.slug || product.id}`;

  return (
    <div
      className={`group bg-white rounded-3xl overflow-hidden border transition-all duration-300 flex flex-col justify-between hover:shadow-xl hover:-translate-y-1 ${
        isPalakova
          ? 'border-amber-200 ring-2 ring-amber-400/20 bg-linear-to-b from-amber-50/40 to-white'
          : 'border-slate-100 hover:border-emerald-200'
      }`}
    >
      {/* Image */}
      <div className="relative aspect-4/3 w-full bg-slate-50 overflow-hidden">
        <Link to={detailUrl} className="block w-full h-full">
          <img
            src={
              product.imageUrl ||
              product.images?.[0] ||
              'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&q=80&w=600'
            }
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
        </Link>

        {/* Top-left Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start">
          {discountPercent > 0 && (
            <span className="bg-orange-500 text-white text-[10px] font-black px-2 py-0.5 rounded-lg uppercase tracking-wide shadow-xs">
              {discountPercent}% OFF
            </span>
          )}
          {isPalakova && (
            <span className="bg-linear-to-r from-amber-500 to-amber-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-lg uppercase tracking-wider shadow-xs flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Special
            </span>
          )}
        </div>

        {/* Top-right Wishlist + Stock */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          <button
            onClick={handleWishlist}
            aria-label="Toggle wishlist"
            className={`p-1.5 rounded-full backdrop-blur-sm transition-colors shadow-xs ${
              inWishlist
                ? 'bg-rose-500 text-white'
                : 'bg-white/90 text-slate-500 hover:text-rose-500'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${inWishlist ? 'fill-current' : ''}`} />
          </button>
        </div>

        {isOutOfStock && (
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center">
            <span className="bg-rose-600 text-white text-xs font-black px-3 py-1.5 rounded-full flex items-center gap-1 shadow-lg">
              <AlertCircle className="w-3.5 h-3.5" /> Out of Stock
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[10px] font-extrabold text-emerald-700 uppercase tracking-wider truncate">
              {product.category || 'Fresh Fruits'}
            </span>
            {product.rating && (
              <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded text-[10px] font-extrabold shrink-0">
                <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                {product.rating}
              </span>
            )}
          </div>

          <Link to={detailUrl}>
            <h3 className="text-sm font-extrabold text-slate-900 line-clamp-1 group-hover:text-emerald-700 transition-colors">
              {product.name}
            </h3>
          </Link>

          <p className="text-[11px] text-slate-500 mt-0.5 font-medium">
            {product.weight || product.unit} •{' '}
            <span className={product.stock <= 10 ? 'text-amber-600 font-bold' : 'text-emerald-600'}>
              {isOutOfStock ? 'Unavailable' : `${product.stock} in stock`}
            </span>
          </p>
        </div>

        {/* Price + Blinkit-style Add Button */}
        <div className="pt-2 border-t border-slate-100 space-y-2.5">
          <div className="flex items-baseline justify-between">
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-black text-slate-900">
                {formatCurrency(price)}
              </span>
              {originalPrice > price && (
                <span className="text-xs text-slate-400 line-through font-semibold">
                  {formatCurrency(originalPrice)}
                </span>
              )}
              <span className="text-[11px] font-semibold text-slate-500">
                / {product.unit || 'Kg'}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {qtyInCart > 0 ? (
              <div className="flex items-center justify-between bg-emerald-600 text-white rounded-xl px-2 py-1.5 font-black text-xs shadow-xs">
                <button
                  onClick={(e) => handleUpdateQty(e, qtyInCart - 1)}
                  className="p-1 hover:bg-emerald-700 rounded-lg"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span>{qtyInCart}</span>
                <button
                  onClick={(e) => handleUpdateQty(e, qtyInCart + 1)}
                  className="p-1 hover:bg-emerald-700 rounded-lg"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className={`py-2 px-3 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
                  isOutOfStock
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-600 hover:text-white border border-emerald-200'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            )}

            <button
              onClick={handleBuyNow}
              disabled={isOutOfStock}
              className={`py-2 px-3 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1 ${
                isOutOfStock
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Buy Now</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
