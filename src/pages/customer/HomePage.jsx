import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  CheckCircle,
  PhoneCall,
  ShoppingBag,
  ArrowRight,
  Tag,
  Copy,
  Check,
  Star,
  Flame,
  Award,
  Sun,
  Plane,
  Mail,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ProductCard from '../../components/product/ProductCard';
import { ProductGridSkeleton } from '../../components/common/SkeletonCard';
import { subscribeNewsletterService } from '../../firebase/storeService';
import { setPageSEO } from '../../utils/seo';

export const HomePage = () => {
  const { products, categories, coupons, reviews, settings, loading } = useData();
  const { recentlyViewed } = useAuth();
  const toast = useToast();

  const [activeProduce, setActiveProduce] = useState(0);
  const [isSliderMoving, setIsSliderMoving] = useState(true);
  const [copiedCode, setCopiedCode] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');

  useEffect(() => {
    setPageSEO({
      title: 'Fresh Fruits, Fruit Delivery & Special Palakova',
      description:
        'Order farm-fresh fruits, seasonal mangoes, imported fruits, fruit combos, fresh juices & Ashwath Fresh Palakova. UPI, Cards, NetBanking & COD. Min order ₹200.',
    });
  }, []);

  const produceShowcaseImages = [
    { name: 'Shimla Apples', type: 'Fresh Fruits', img: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&q=85&w=800' },
    { name: 'Alphonso Mangoes', type: 'Seasonal Fruits', img: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&q=85&w=800' },
    { name: 'Robusta Bananas', type: 'Fresh Fruits', img: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&q=85&w=800' },
    { name: 'Zespri Kiwi', type: 'Imported Fruits', img: 'https://images.unsplash.com/photo-1585059819970-311922c2a0bf?auto=format&fit=crop&q=85&w=800' },
    { name: 'Hybrid Watermelon', type: 'Seasonal Fruits', img: 'https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&q=85&w=800' },
    { name: 'Royal Pomegranate', type: 'Fresh Fruits', img: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?auto=format&fit=crop&q=85&w=800' },
  ];

  const sliderItems = [...produceShowcaseImages, ...produceShowcaseImages];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveProduce((cur) => cur + 1);
    }, 4000);
    return () => window.clearInterval(timer);
  }, []);

  const activeProducts = products.filter((p) => p.active);
  const trendingFruits = activeProducts
    .filter((p) => p.trending && p.category !== 'Special Products')
    .slice(0, 4);
  const bestSellers = activeProducts
    .filter((p) => p.bestSeller && p.category !== 'Special Products')
    .slice(0, 4);
  const seasonalFruits = activeProducts
    .filter((p) => p.category === 'Seasonal Fruits' || p.category === 'Tropical Fruits')
    .slice(0, 4);
  const importedFruits = activeProducts
    .filter((p) => p.category === 'Imported Fruits')
    .slice(0, 4);
  const recentProducts = recentlyViewed
    .map((id) => activeProducts.find((p) => p.id === id))
    .filter(Boolean)
    .slice(0, 4);
  const recommendedProducts = activeProducts
    .filter((p) => p.featured && p.category !== 'Special Products')
    .slice(0, 4);

  const palakovaProduct =
    activeProducts.find(
      (p) => p.category === 'Special Products' || p.name?.toLowerCase().includes('palakova')
    ) || {
      id: 'prod-palakova-01',
      slug: 'ashwath-fresh-palakova',
      name: 'Ashwath Fresh Palakova',
      description:
        'Traditional authentic homemade milk sweet made with pure high-quality fresh milk and sugar directly from Tadakanapally.',
      category: 'Special Products',
      originalPrice: 150,
      price: 130,
      discountPercent: 13,
      unit: '250 grams',
      weight: '250g',
      imageUrl: '/palakova.svg',
      stock: 50,
      featured: true,
      active: true,
    };

  const handleCopyCoupon = (code) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    toast?.success(`Coupon ${code} copied! Apply it in Cart.`);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    await subscribeNewsletterService(newsletterEmail);
    toast?.success('Subscribed! Watch your inbox for weekly fresh fruit offers.');
    setNewsletterEmail('');
  };

  return (
    <div className="space-y-14 bg-[linear-gradient(180deg,#f8fafc_0%,#ffffff_40%,#f0fdf4_100%)] pb-20">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden rounded-b-[2.5rem] bg-linear-to-br from-[#063b2b] via-emerald-900 to-[#092f24] py-12 text-white shadow-2xl sm:py-16 lg:py-20">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#22c55e_1px,transparent_1px)] bg-size-[16px_16px]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
              <div className="inline-flex items-center space-x-2 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-4 py-1.5 text-xs font-bold text-emerald-100 backdrop-blur-md">
                <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
                <span>100% Farm Fresh Fruits • UPI, Cards & Cash on Delivery</span>
              </div>

              <h1 className="text-4xl font-black leading-[1.04] tracking-tight sm:text-5xl lg:text-6xl">
                FRESH FRUITS,
                <br />
                <span className="text-transparent bg-clip-text bg-linear-to-r from-amber-300 via-yellow-200 to-emerald-200">
                  DELIVERED TO YOUR DOOR
                </span>
              </h1>

              <p className="text-base sm:text-lg font-semibold text-emerald-100">
                Fresh • Hygienic • Quality-Checked Fruits with Live GPS Tracking
              </p>

              <p className="text-xs sm:text-sm text-emerald-200/90 leading-relaxed max-w-xl mx-auto lg:mx-0">
                Shop handpicked Shimla apples, Alphonso mangoes, imported kiwis, fruit combos, cold-pressed juices, and our signature Ashwath Fresh Palakova. Minimum order ₹200.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-2">
                <Link
                  to="/shop"
                  className="w-full sm:w-auto bg-amber-400 hover:bg-amber-300 text-emerald-950 font-black px-8 py-3.5 rounded-2xl shadow-lg flex items-center justify-center gap-2 text-sm transition-transform hover:scale-105"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>SHOP NOW</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/category/fresh-fruits"
                  className="w-full sm:w-auto border border-white/25 bg-white/10 hover:bg-white/20 text-white font-bold px-8 py-3.5 rounded-2xl backdrop-blur text-sm text-center"
                >
                  VIEW FRUITS
                </Link>
              </div>

              <div className="mx-auto grid max-w-md grid-cols-3 gap-3 border-t border-emerald-700/60 pt-5 text-center lg:mx-0 lg:text-left">
                <div className="rounded-xl bg-white/5 px-3 py-2">
                  <span className="block text-lg font-black text-amber-300">₹200</span>
                  <span className="text-[10px] text-emerald-200 uppercase font-bold">Min Order</span>
                </div>
                <div className="rounded-xl bg-white/5 px-3 py-2">
                  <span className="block text-lg font-black text-amber-300">Live GPS</span>
                  <span className="text-[10px] text-emerald-200 uppercase font-bold">Order Tracking</span>
                </div>
                <div className="rounded-xl bg-white/5 px-3 py-2">
                  <span className="block text-lg font-black text-amber-300">UPI / COD</span>
                  <span className="text-[10px] text-emerald-200 uppercase font-bold">Easy Payments</span>
                </div>
              </div>
            </div>

            {/* Right Slider */}
            <div className="lg:col-span-5">
              <div className="relative max-w-md mx-auto">
                <div className="absolute -inset-2 bg-linear-to-r from-amber-400 to-emerald-400 rounded-3xl blur-xl opacity-30 animate-pulse-subtle" />
                <div className="relative overflow-hidden rounded-4xl border border-white/20 bg-emerald-950/40 p-4 shadow-2xl backdrop-blur-md">
                  <div className="relative aspect-[1.15] overflow-hidden rounded-3xl bg-white/10">
                    <div
                      className={`flex h-full ${isSliderMoving ? 'transition-transform duration-700 ease-in-out' : ''}`}
                      style={{ transform: `translateX(-${activeProduce * 100}%)` }}
                      onTransitionEnd={() => {
                        if (activeProduce >= produceShowcaseImages.length) {
                          setIsSliderMoving(false);
                          setActiveProduce(0);
                        }
                      }}
                    >
                      {sliderItems.map((produce, index) => (
                        <div key={`${produce.name}-${index}`} className="relative h-full min-w-full">
                          <img src={produce.img} alt={produce.name} className="h-full w-full object-cover" />
                          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-linear-to-t from-slate-950/90 to-transparent p-5 pt-16">
                            <div>
                              <span className="block text-[10px] font-black uppercase tracking-[0.18em] text-amber-300">
                                {produce.type}
                              </span>
                              <span className="mt-1 block text-xl font-black text-white">{produce.name}</span>
                            </div>
                            <Link
                              to="/shop"
                              className="rounded-full bg-amber-400 px-3 py-1 text-[10px] font-black text-emerald-950"
                            >
                              Order Now
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSliderMoving(true);
                        setActiveProduce((c) => (c === 0 ? produceShowcaseImages.length - 1 : c - 1));
                      }}
                      aria-label="Previous fruit"
                      className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/45 text-white hover:bg-slate-950/80"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSliderMoving(true);
                        setActiveProduce((c) => c + 1);
                      }}
                      aria-label="Next fruit"
                      className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/45 text-white hover:bg-slate-950/80"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TODAY'S OFFERS & COUPONS BANNER */}
      {coupons.filter((c) => c.active).length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
              <Tag className="w-5 h-5 text-orange-500" />
              <span>Today's Offers & Promo Coupons</span>
            </h2>
            <Link to="/cart" className="text-xs font-bold text-emerald-700 hover:underline">
              Apply in Cart →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {coupons
              .filter((c) => c.active)
              .slice(0, 3)
              .map((coupon) => (
                <div
                  key={coupon.id}
                  className="bg-linear-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between gap-3 shadow-xs"
                >
                  <div>
                    <span className="inline-block bg-orange-500 text-white text-[10px] font-black px-2 py-0.5 rounded uppercase">
                      {coupon.type === 'percentage' ? `${coupon.value}% OFF` : `₹${coupon.value} OFF`}
                    </span>
                    <h3 className="text-sm font-extrabold text-slate-900 mt-1">{coupon.title}</h3>
                    <p className="text-[11px] text-slate-600">{coupon.description}</p>
                  </div>
                  <button
                    onClick={() => handleCopyCoupon(coupon.code)}
                    className="shrink-0 bg-white hover:bg-amber-100 border border-dashed border-amber-400 px-3 py-2 rounded-xl text-xs font-black text-amber-900 flex items-center gap-1.5"
                  >
                    {copiedCode === coupon.code ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <span>{coupon.code}</span>
                        <Copy className="w-3.5 h-3.5 text-amber-600" />
                      </>
                    )}
                  </button>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* SHOP BY CATEGORY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex justify-between items-end border-b border-slate-100 pb-3">
          <div>
            <span className="text-[11px] font-extrabold text-emerald-600 uppercase tracking-wider block">
              Explore Aisles
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">Shop by Category</h2>
          </div>
          <Link to="/shop" className="text-xs font-bold text-emerald-700 hover:underline flex items-center gap-1">
            All Categories <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-9 gap-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/category/${cat.slug}`}
              className="group bg-white hover:bg-emerald-600 border border-slate-200/80 hover:border-emerald-600 rounded-2xl p-3 text-center transition-all shadow-xs hover:shadow-md flex flex-col items-center justify-center gap-2"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 group-hover:bg-white/20 group-hover:text-white flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-slate-800 group-hover:text-white line-clamp-2 leading-tight">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* TRENDING FRUITS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex justify-between items-end border-b border-slate-100 pb-3">
          <div>
            <span className="text-[11px] font-extrabold text-orange-600 uppercase tracking-wider flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" /> Popular Right Now
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">Trending Fruits</h2>
          </div>
          <Link to="/shop" className="text-xs font-bold text-emerald-700 hover:underline">
            View All →
          </Link>
        </div>
        {loading ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {trendingFruits.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* BEST SELLERS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex justify-between items-end border-b border-slate-100 pb-3">
          <div>
            <span className="text-[11px] font-extrabold text-emerald-600 uppercase tracking-wider flex items-center gap-1">
              <Award className="w-3.5 h-3.5" /> Customer Favorites
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">Best Sellers</h2>
          </div>
          <Link to="/shop" className="text-xs font-bold text-emerald-700 hover:underline">
            Shop All →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {bestSellers.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* SEASONAL & IMPORTED FRUITS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-amber-50/70 border border-amber-200/70 rounded-3xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <span className="text-[10px] font-black uppercase text-amber-700 flex items-center gap-1">
                <Sun className="w-3.5 h-3.5" /> Peak Harvest
              </span>
              <h3 className="text-xl font-black text-slate-900">Seasonal & Tropical</h3>
            </div>
            <Link to="/category/seasonal-fruits" className="text-xs font-bold text-amber-800 hover:underline">
              Explore →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {seasonalFruits.slice(0, 2).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>

        <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-3xl p-6 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <span className="text-[10px] font-black uppercase text-emerald-700 flex items-center gap-1">
                <Plane className="w-3.5 h-3.5" /> Exotic Orchards
              </span>
              <h3 className="text-xl font-black text-slate-900">Imported Fruits</h3>
            </div>
            <Link to="/category/imported-fruits" className="text-xs font-bold text-emerald-800 hover:underline">
              Explore →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {importedFruits.slice(0, 2).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* SPECIAL PRODUCT: ASHWATH FRESH PALAKOVA */}
      <section id="palakova" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-4xl bg-linear-to-br from-amber-600 via-amber-700 to-orange-800 p-6 text-white shadow-xl sm:p-10">
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-flex items-center space-x-1.5 rounded-full border border-amber-200/30 bg-amber-950/30 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-100">
                <Sparkles className="w-3.5 h-3.5 text-yellow-200" />
                <span>Special Products</span>
              </span>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
                ASHWATH FRESH PALAKOVA
              </h2>
              <p className="max-w-xl text-sm leading-relaxed text-amber-100">
                {palakovaProduct.description}
              </p>
              <div className="flex items-baseline space-x-2">
                <span className="text-3xl sm:text-4xl font-black">₹{palakovaProduct.price}</span>
                <span className="text-sm font-bold text-amber-200">/ {palakovaProduct.unit}</span>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="max-w-xs mx-auto text-slate-900">
                <ProductCard product={palakovaProduct} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* RECENTLY VIEWED & RECOMMENDED */}
      {recentProducts.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <h2 className="text-2xl font-black text-slate-900 border-b border-slate-100 pb-3">
            Recently Viewed Fruits
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {recentProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex justify-between items-end border-b border-slate-100 pb-3">
          <h2 className="text-2xl font-black text-slate-900">Recommended For You</h2>
          <Link to="/shop" className="text-xs font-bold text-emerald-700 hover:underline">
            Browse All →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {recommendedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* CUSTOMER REVIEWS */}
      <section className="bg-slate-100/80 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="text-center max-w-xl mx-auto space-y-1">
            <span className="text-xs font-extrabold text-emerald-600 uppercase tracking-wider">
              Verified Buyers
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">What Our Customers Say</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.slice(0, 3).map((rev) => (
              <div
                key={rev.id}
                className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-3"
              >
                <div className="flex items-center gap-1 text-amber-400">
                  {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                {rev.title && <h4 className="text-sm font-extrabold text-slate-900">{rev.title}</h4>}
                <p className="text-xs text-slate-600 leading-relaxed">"{rev.comment}"</p>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-900">{rev.userName}</span>
                  {rev.verifiedPurchase && (
                    <span className="text-emerald-700 font-bold flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" /> Verified Buyer
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* NEWSLETTER & CALL CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-emerald-900 text-white rounded-3xl p-8 space-y-4">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-black uppercase">
            <Mail className="w-4 h-4" /> Fresh Harvest Alerts
          </div>
          <h3 className="text-2xl font-black">Get Weekly Fruit Combos & Offers</h3>
          <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-3">
            <input
              type="email"
              required
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="Enter your email address"
              className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-xs text-white placeholder:text-emerald-200 focus:outline-none focus:bg-white/20"
            />
            <button
              type="submit"
              className="bg-amber-400 hover:bg-amber-300 text-emerald-950 font-black text-xs px-6 py-3 rounded-xl"
            >
              Subscribe
            </button>
          </form>
        </div>

        <div className="bg-slate-900 text-white rounded-3xl p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center sm:text-left">
            <h3 className="text-2xl font-black">Order by Phone or Bulk Inquiry</h3>
            <p className="text-xs text-slate-400">
              Serving Tadakanapally, Kurnool & Bairamalguda, Hyderabad.
            </p>
          </div>
          <a
            href={`tel:${settings.phone || '9346763478'}`}
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-black px-7 py-3.5 rounded-2xl shadow-lg flex items-center gap-2 text-sm shrink-0"
          >
            <PhoneCall className="w-4 h-4" />
            <span>{settings.phone || '9346763478'}</span>
          </a>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
