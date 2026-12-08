import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Zap,
  ArrowLeft,
  ShieldCheck,
  Truck,
  Sparkles,
  Plus,
  Minus,
  AlertCircle,
  Heart,
  Star,
  MapPin,
  CheckCircle2,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { reviewSchema } from '../../utils/validation';
import { setPageSEO, injectProductStructuredData } from '../../utils/seo';
import ProductCard from '../../components/product/ProductCard';

export const ProductDetailPage = () => {
  const { id, slug } = useParams();
  const lookup = slug || id;
  const { products, reviews, submitReview, settings } = useData();
  const { addToCart } = useCart();
  const { currentUser, isInWishlist, toggleWishlist, addRecentlyViewed } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const product = products.find((p) => p.slug === lookup || p.id === lookup);

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [pincode, setPincode] = useState('500074');
  const [pincodeStatus, setPincodeStatus] = useState(null);

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setSelectedImageIdx(0);
    if (product) {
      addRecentlyViewed(product.id);
      setSelectedVariant(
        product.variants?.[0] || {
          unit: product.unit || 'Kg',
          weight: product.weight || product.unit || 'Kg',
          originalPrice: product.originalPrice || product.price,
          price: product.price,
        }
      );
      setPageSEO({
        title: product.name,
        description: product.description,
        image: product.imageUrl,
      });
      injectProductStructuredData(product);
    }
    return () => injectProductStructuredData(null);
  }, [lookup, product?.id]);

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center space-y-4">
        <h2 className="text-2xl font-bold text-slate-800">Product Not Found</h2>
        <p className="text-xs text-slate-500">The product you are looking for might have been removed.</p>
        <Link to="/shop" className="inline-block bg-emerald-600 text-white px-6 py-2.5 rounded-xl font-bold text-xs">
          Back to Shop
        </Link>
      </div>
    );
  }

  const gallery =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : [product.imageUrl || 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&q=80&w=600'];

  const activePrice = Number(selectedVariant?.price ?? product.price);
  const activeOriginalPrice = Number(selectedVariant?.originalPrice ?? product.originalPrice ?? activePrice);
  const discountPercent =
    activeOriginalPrice > activePrice
      ? Math.round(((activeOriginalPrice - activePrice) / activeOriginalPrice) * 100)
      : Number(product.discountPercent || 0);

  const isOutOfStock = Number(product.stock) <= 0;
  const inWishlist = isInWishlist(product.id);
  const productReviews = reviews.filter((r) => r.productId === product.id);

  const handleCheckPincode = (e) => {
    e.preventDefault();
    const cleaned = pincode.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setPincodeStatus({ ok: false, text: 'Enter a valid 6-digit pincode.' });
      return;
    }
    const serviceable = settings.serviceablePincodes || ['500074', '500079'];
    if (serviceable.includes(cleaned) || cleaned.startsWith('500') || cleaned.startsWith('518')) {
      setPincodeStatus({
        ok: true,
        text: `Express delivery available to ${cleaned}! Est. 30–45 mins.`,
      });
    } else {
      setPincodeStatus({
        ok: false,
        text: `Standard delivery available or call ${settings.phone} to confirm ${cleaned}.`,
      });
    }
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(product, quantity, selectedVariant);
    toast?.success(`${product.name} (${selectedVariant?.unit || product.unit}) added to cart!`);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    addToCart(product, quantity, selectedVariant);
    navigate('/cart');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!currentUser) {
      toast?.warning('Please login to submit a product review.');
      navigate('/login');
      return;
    }
    const parsed = reviewSchema.safeParse({
      rating: reviewRating,
      title: reviewTitle,
      comment: reviewComment,
    });
    if (!parsed.success) {
      toast?.error(parsed.error.errors[0]?.message || 'Invalid review');
      return;
    }

    setSubmittingReview(true);
    try {
      await submitReview({
        productId: product.id,
        userId: currentUser.uid,
        userName: currentUser.name || currentUser.displayName || 'Customer',
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
        verifiedPurchase: true,
      });
      setReviewTitle('');
      setReviewComment('');
      toast?.success('Thank you! Your review has been published.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const relatedProducts = products
    .filter((p) => p.id !== product.id && p.active && (p.category === product.category || p.featured))
    .slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12 pb-24">
      <Link to="/shop" className="inline-flex items-center text-xs font-bold text-slate-600 hover:text-emerald-700 gap-1">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Shop</span>
      </Link>

      {/* Main Details Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-10 shadow-sm grid grid-cols-1 lg:grid-cols-2 gap-10">
        {/* Multi-Image Gallery */}
        <div className="space-y-4">
          <div className="relative aspect-4/3 w-full bg-slate-50 rounded-2xl overflow-hidden border border-slate-100">
            <img src={gallery[selectedImageIdx]} alt={product.name} className="w-full h-full object-cover" />
            {discountPercent > 0 && (
              <span className="absolute top-4 left-4 bg-orange-500 text-white text-xs font-black px-3 py-1 rounded-full shadow-md">
                {discountPercent}% OFF
              </span>
            )}
            <button
              onClick={async () => {
                const added = await toggleWishlist(product.id);
                toast?.info(added ? 'Added to Wishlist' : 'Removed from Wishlist');
              }}
              className={`absolute top-4 right-4 p-2.5 rounded-full shadow-md transition-colors ${
                inWishlist ? 'bg-rose-500 text-white' : 'bg-white text-slate-600 hover:text-rose-500'
              }`}
              aria-label="Toggle wishlist"
            >
              <Heart className={`w-5 h-5 ${inWishlist ? 'fill-current' : ''}`} />
            </button>
          </div>

          {gallery.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`w-20 h-16 rounded-xl overflow-hidden border-2 shrink-0 ${
                    selectedImageIdx === idx ? 'border-emerald-600' : 'border-slate-200 opacity-70'
                  }`}
                >
                  <img src={imgUrl} alt={`${product.name} view ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Specifications & Controls */}
        <div className="space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-emerald-700 uppercase tracking-wider bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                {product.category}
              </span>
              {isOutOfStock ? (
                <span className="text-xs font-bold text-rose-600 bg-rose-50 px-3 py-1 rounded-full flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> Out of Stock
                </span>
              ) : (
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                  In Stock ({product.stock} left)
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{product.name}</h1>

            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 px-2.5 py-1 rounded-full font-bold border border-amber-200">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {product.rating || 4.8} ({productReviews.length || product.reviewCount || 12} reviews)
              </span>
            </div>

            <div className="flex items-baseline gap-2.5 pt-2 border-b border-slate-100 pb-4">
              <span className="text-3xl sm:text-4xl font-black text-slate-900">
                {formatCurrency(activePrice)}
              </span>
              {activeOriginalPrice > activePrice && (
                <span className="text-base text-slate-400 line-through font-bold">
                  {formatCurrency(activeOriginalPrice)}
                </span>
              )}
              <span className="text-sm font-bold text-slate-500">
                / {selectedVariant?.unit || product.unit}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pt-1">
              {product.description}
            </p>
          </div>

          {/* Unit / Weight Variant Selection */}
          {Array.isArray(product.variants) && product.variants.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-extrabold text-slate-700 uppercase tracking-wider block">
                Select Pack Size / Unit:
              </span>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v, idx) => {
                  const active = selectedVariant?.unit === v.unit;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedVariant(v)}
                      className={`px-4 py-2 rounded-xl border text-xs font-bold transition-all ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
                      }`}
                    >
                      {v.unit} — {formatCurrency(v.price)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="space-y-4 pt-2 border-t border-slate-100">
            <div className="flex items-center space-x-4">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Quantity:</span>
              <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50 p-1">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="p-1.5 hover:bg-white rounded-lg text-slate-700"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center text-sm font-black text-slate-900">{quantity}</span>
                <button
                  onClick={() => setQuantity(Math.min(product.stock || 99, quantity + 1))}
                  className="p-1.5 hover:bg-white rounded-lg text-slate-700"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className={`py-3.5 px-4 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                  isOutOfStock
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-600 hover:text-white border border-emerald-200'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>

              <button
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                className={`py-3.5 px-4 rounded-2xl text-xs font-extrabold text-white flex items-center justify-center gap-2 shadow-md transition-all ${
                  isOutOfStock ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                <Zap className="w-4 h-4" />
                <span>Buy Now</span>
              </button>
            </div>
          </div>

          {/* Delivery Pincode Availability Checker */}
          <form onSubmit={handleCheckPincode} className="bg-slate-50 p-4 rounded-2xl border border-slate-200/70 space-y-2">
            <label className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" /> Check Delivery Availability
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="Enter 6-digit pincode (e.g. 500074)"
                className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2 rounded-xl"
              >
                Check
              </button>
            </div>
            {pincodeStatus && (
              <p className={`text-[11px] font-bold ${pincodeStatus.ok ? 'text-emerald-700' : 'text-amber-700'}`}>
                {pincodeStatus.text}
              </p>
            )}
          </form>

          <div className="grid grid-cols-2 gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-xl">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>UPI, Cards & COD Accepted</span>
            </div>
            <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-xl">
              <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Min Order ₹200</span>
            </div>
          </div>
        </div>
      </div>

      {/* Ratings & Reviews Section */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-4">
          <h2 className="text-xl font-black text-slate-900">Write a Customer Review</h2>
          <form onSubmit={handleSubmitReview} className="space-y-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Rating</label>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-1"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Headline (Optional)</label>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="e.g. Very sweet and fresh!"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Your Review *</label>
              <textarea
                rows={3}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share quality, freshness, and delivery experience..."
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-5 py-2.5 rounded-xl"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h3 className="text-lg font-black text-slate-900">
            Customer Reviews ({productReviews.length})
          </h3>
          {productReviews.length === 0 ? (
            <p className="text-xs text-slate-500 bg-slate-50 p-6 rounded-2xl">
              Be the first to review {product.name}!
            </p>
          ) : (
            <div className="space-y-3">
              {productReviews.map((rev) => (
                <div key={rev.id} className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-amber-400">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" />
                      ))}
                      {rev.title && (
                        <span className="text-xs font-extrabold text-slate-900 ml-1.5">{rev.title}</span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400">{formatDate(rev.createdAt)}</span>
                  </div>
                  <p className="text-xs text-slate-700">{rev.comment}</p>
                  <div className="text-[11px] font-bold text-slate-600 flex items-center gap-2">
                    <span>{rev.userName}</span>
                    {rev.verifiedPurchase && (
                      <span className="text-emerald-700 flex items-center gap-0.5 text-[10px]">
                        <CheckCircle2 className="w-3 h-3" /> Verified Purchase
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="space-y-5">
          <h2 className="text-xl font-black text-slate-900 border-b border-slate-100 pb-3">
            Related Fresh Products
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductDetailPage;
