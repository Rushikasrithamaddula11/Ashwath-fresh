import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ShoppingBag,
  Search,
  Menu,
  X,
  User,
  PhoneCall,
  MapPin,
  ShieldCheck,
  LogOut,
  ChevronDown,
  Heart,
  Bell,
  Truck,
  Home,
  LayoutGrid,
  Package,
  CheckCheck,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useNotifications } from '../../context/NotificationContext';
import BrandLogo from '../common/BrandLogo';
import { formatCurrency, formatTimeAgo } from '../../utils/formatters';

export const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const { totalItemCount, subtotal } = useCart();
  const { currentUser, isAdmin, isDeliveryPartner, wishlist, logout } = useAuth();
  const { products, categories, settings, searchQuery, setSearchQuery } = useData();
  const { notifications, unreadCount, markAsRead, markAllAsRead, requestPushPermission } =
    useNotifications();

  const navigate = useNavigate();
  const location = useLocation();
  const searchRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchSuggestions =
    searchQuery.trim().length >= 1
      ? products
          .filter(
            (p) =>
              p.active &&
              (p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (p.category || '').toLowerCase().includes(searchQuery.toLowerCase()))
          )
          .slice(0, 6)
      : [];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchFocused(false);
    if (location.pathname !== '/shop') {
      navigate('/shop');
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-xs">
        {/* Top Announcement Strip */}
        <div className="bg-emerald-800 text-white text-[11px] py-1.5 px-4">
          <div className="max-w-7xl mx-auto flex justify-between items-center gap-3">
            <div className="flex items-center space-x-2.5 overflow-hidden">
              <span className="bg-amber-400 text-emerald-950 px-2 py-0.5 rounded font-black text-[10px] uppercase tracking-wider shrink-0">
                UPI • CARDS • COD
              </span>
              <span className="truncate font-medium">
                {settings.bannerMessage ||
                  'Fresh Fruits Delivered to Your Door • Min Order ₹200'}
              </span>
            </div>
            <div className="hidden md:flex items-center space-x-4 text-emerald-100 shrink-0">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-300" />
                {settings.address?.originLocation || 'Tadakanapally, Kurnool'}
              </span>
              <a
                href={`tel:${settings.phone || '9346763478'}`}
                className="flex items-center gap-1 hover:text-white font-semibold"
              >
                <PhoneCall className="w-3.5 h-3.5 text-amber-300" />
                {settings.phone || '9346763478'}
              </a>
              <Link to="/delivery/login" className="hover:text-amber-300 flex items-center gap-1">
                <Truck className="w-3.5 h-3.5" /> Rider Portal
              </Link>
            </div>
          </div>
        </div>

        {/* Main Header Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-18 sm:h-20 gap-4">
            {/* Brand Logo */}
            <Link to="/" className="flex items-center space-x-2.5 shrink-0 group">
              <BrandLogo
                src={settings.logoUrl}
                alt={settings.storeName || 'ASHWATH Fresh'}
                className="h-11 w-11 sm:h-12 sm:w-12 rounded-2xl bg-emerald-50 p-1 border border-emerald-100"
              />
              <div>
                <span className="text-lg sm:text-xl font-black text-slate-900 tracking-tight block group-hover:text-emerald-700 transition-colors">
                  {settings.storeName || 'ASHWATH Fresh'}
                </span>
                <span className="text-[10px] font-bold text-emerald-600 tracking-wider uppercase block -mt-0.5">
                  Fresh Fruit Delivery
                </span>
              </div>
            </Link>

            {/* Search Input with Live Dropdown Suggestions (Desktop) */}
            <div ref={searchRef} className="hidden lg:block flex-1 max-w-md relative">
              <form onSubmit={handleSearchSubmit} className="relative">
                <input
                  type="text"
                  placeholder="Search apples, mangoes, kiwi, palakova..."
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchFocused(true);
                  }}
                  className="w-full pl-10 pr-12 py-2.5 bg-slate-100/90 border border-slate-200/70 rounded-2xl text-xs font-medium focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-all"
                />
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-10 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className="absolute right-1.5 top-1.5 bg-emerald-600 hover:bg-emerald-700 text-white p-1.5 rounded-xl transition-colors"
                  aria-label="Search fruits"
                >
                  <Search className="w-3.5 h-3.5" />
                </button>
              </form>

              {searchFocused && searchSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-50">
                  <div className="px-3 py-1.5 bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    Matching Products
                  </div>
                  {searchSuggestions.map((item) => (
                    <Link
                      key={item.id}
                      to={`/product/${item.slug || item.id}`}
                      onClick={() => setSearchFocused(false)}
                      className="flex items-center justify-between px-3.5 py-2.5 hover:bg-emerald-50/70 transition-colors border-b border-slate-50 last:border-b-0"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-9 h-9 rounded-lg object-cover border border-slate-100"
                        />
                        <div>
                          <span className="text-xs font-bold text-slate-900 block">{item.name}</span>
                          <span className="text-[10px] text-emerald-600 font-semibold">
                            {item.category} • {item.unit}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-black text-slate-900">
                        {formatCurrency(item.price)}
                      </span>
                    </Link>
                  ))}
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="w-full py-2 text-center text-xs font-bold text-emerald-700 bg-emerald-50/60 hover:bg-emerald-100/80"
                  >
                    View all results for "{searchQuery}" →
                  </button>
                </div>
              )}
            </div>

            {/* Desktop Nav & Actions */}
            <div className="hidden md:flex items-center space-x-4">
              <nav className="flex items-center space-x-5 text-xs font-bold text-slate-700">
                <Link
                  to="/"
                  className={`hover:text-emerald-600 ${
                    location.pathname === '/' ? 'text-emerald-700' : ''
                  }`}
                >
                  Home
                </Link>
                <Link
                  to="/shop"
                  className={`hover:text-emerald-600 ${
                    location.pathname.startsWith('/shop') || location.pathname.startsWith('/category')
                      ? 'text-emerald-700'
                      : ''
                  }`}
                >
                  Shop
                </Link>
                <Link
                  to="/orders"
                  className={`hover:text-emerald-600 ${
                    location.pathname.startsWith('/orders') || location.pathname.startsWith('/track')
                      ? 'text-emerald-700'
                      : ''
                  }`}
                >
                  Orders
                </Link>
                <Link
                  to="/about"
                  className={`hover:text-emerald-600 ${
                    location.pathname === '/about' ? 'text-emerald-700' : ''
                  }`}
                >
                  About
                </Link>
                <Link
                  to="/contact"
                  className={`hover:text-emerald-600 ${
                    location.pathname === '/contact' ? 'text-emerald-700' : ''
                  }`}
                >
                  Contact
                </Link>
              </nav>

              <div className="h-5 w-px bg-slate-200" />

              {/* Wishlist */}
              <Link
                to="/wishlist"
                title="Wishlist"
                className="relative p-2 rounded-full hover:bg-rose-50 text-slate-600 hover:text-rose-600 transition-colors"
              >
                <Heart className="w-5 h-5" />
                {wishlist.length > 0 && (
                  <span className="absolute top-0.5 right-0.5 bg-rose-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                    {wishlist.length}
                  </span>
                )}
              </Link>

              {/* Notification Bell */}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen(!notifOpen)}
                  title="Notifications"
                  className="relative p-2 rounded-full hover:bg-slate-100 text-slate-600 hover:text-emerald-700 transition-colors"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-0.5 right-0.5 bg-amber-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 z-50 overflow-hidden">
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-900">
                        Notifications ({unreadCount})
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={requestPushPermission}
                          className="text-[10px] font-bold text-emerald-700 hover:underline"
                        >
                          Enable Push
                        </button>
                        {unreadCount > 0 && (
                          <button
                            onClick={markAllAsRead}
                            className="text-[10px] font-bold text-slate-500 hover:text-slate-800 flex items-center gap-0.5"
                          >
                            <CheckCheck className="w-3 h-3" /> Read all
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-50">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-400">
                          No notifications yet. Order updates appear here in real time.
                        </div>
                      ) : (
                        notifications.slice(0, 10).map((n) => (
                          <div
                            key={n.id}
                            onClick={() => {
                              markAsRead(n.id);
                              setNotifOpen(false);
                              if (n.orderId) navigate(`/track/${n.orderId}`);
                            }}
                            className={`p-3.5 cursor-pointer hover:bg-slate-50 transition-colors ${
                              !n.read ? 'bg-emerald-50/50' : ''
                            }`}
                          >
                            <div className="flex justify-between items-start gap-2">
                              <span className="text-xs font-bold text-slate-900">{n.title}</span>
                              <span className="text-[10px] text-slate-400 shrink-0">
                                {formatTimeAgo(n.createdAt)}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                              {n.message}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Cart Button */}
              <Link
                to="/cart"
                className="relative flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-2xl transition-all shadow-sm"
              >
                <div className="relative">
                  <ShoppingBag className="w-4 h-4" />
                  {totalItemCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-amber-400 text-emerald-950 text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                      {totalItemCount}
                    </span>
                  )}
                </div>
                <div className="text-left text-xs font-extrabold">
                  <span>{totalItemCount > 0 ? formatCurrency(subtotal) : 'Cart'}</span>
                </div>
              </Link>

              {/* User Account Dropdown */}
              <div className="relative">
                {currentUser ? (
                  <button
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-2 rounded-2xl text-xs font-bold transition-colors"
                  >
                    <User className="w-4 h-4 text-emerald-600" />
                    <span className="max-w-[85px] truncate">
                      {currentUser.name || currentUser.displayName || 'Account'}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                  </button>
                ) : (
                  <Link
                    to="/login"
                    className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 hover:text-emerald-700 border border-slate-200 px-3.5 py-2 rounded-2xl transition-colors"
                  >
                    <User className="w-4 h-4 text-emerald-600" />
                    <span>Login</span>
                  </Link>
                )}

                {userDropdownOpen && currentUser && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-xs font-extrabold text-slate-900 truncate">
                        {currentUser.name || currentUser.displayName || 'Customer'}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {currentUser.email || currentUser.phone}
                      </p>
                    </div>
                    <Link
                      to="/orders"
                      onClick={() => setUserDropdownOpen(false)}
                      className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      My Orders & Tracking
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setUserDropdownOpen(false)}
                      className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      My Profile & Settings
                    </Link>
                    <Link
                      to="/addresses"
                      onClick={() => setUserDropdownOpen(false)}
                      className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      Saved Addresses
                    </Link>
                    <Link
                      to="/wishlist"
                      onClick={() => setUserDropdownOpen(false)}
                      className="block px-4 py-2 text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      My Wishlist ({wishlist.length})
                    </Link>

                    {isAdmin && (
                      <Link
                        to="/admin/dashboard"
                        onClick={() => setUserDropdownOpen(false)}
                        className="block px-4 py-2 text-xs font-extrabold text-amber-700 bg-amber-50 hover:bg-amber-100"
                      >
                        Admin Dashboard
                      </Link>
                    )}

                    {isDeliveryPartner && (
                      <Link
                        to="/delivery/dashboard"
                        onClick={() => setUserDropdownOpen(false)}
                        className="block px-4 py-2 text-xs font-extrabold text-indigo-700 bg-indigo-50 hover:bg-indigo-100"
                      >
                        Delivery Partner Dashboard
                      </Link>
                    )}

                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        logout();
                      }}
                      className="w-full text-left px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center border-t border-slate-100 mt-1"
                    >
                      <LogOut className="w-3.5 h-3.5 mr-1.5" /> Logout
                    </button>
                  </div>
                )}
              </div>

              {!isAdmin && (
                <Link
                  to="/admin/login"
                  title="Admin Portal"
                  className="p-2 text-slate-400 hover:text-emerald-700 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <ShieldCheck className="w-5 h-5" />
                </Link>
              )}
            </div>

            {/* Mobile Header Right */}
            <div className="flex items-center space-x-2 md:hidden">
              <Link
                to="/wishlist"
                className="relative p-2 text-slate-700 hover:bg-slate-100 rounded-full"
              >
                <Heart className="w-5 h-5" />
                {wishlist.length > 0 && (
                  <span className="absolute top-0.5 right-0.5 bg-rose-500 text-white text-[9px] font-bold w-3.5 h-3.5 rounded-full flex items-center justify-center">
                    {wishlist.length}
                  </span>
                )}
              </Link>
              <Link
                to="/cart"
                className="relative p-2 text-emerald-700 bg-emerald-50 rounded-full"
              >
                <ShoppingBag className="w-5 h-5" />
                {totalItemCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-amber-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {totalItemCount}
                  </span>
                )}
              </Link>
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-xl text-slate-700 hover:bg-slate-100"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* Mobile Search Bar */}
          <div className="pb-3 lg:hidden">
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                placeholder="Search fresh fruits, apples, palakova..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-100 border border-slate-200 rounded-2xl text-xs focus:outline-none focus:bg-white focus:border-emerald-500"
              />
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
            </form>
          </div>
        </div>

        {/* Mobile Slide Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-100 bg-white px-4 pt-3 pb-6 space-y-3 shadow-2xl max-h-[75vh] overflow-y-auto">
            <div className="grid grid-cols-2 gap-2">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 text-slate-800"
              >
                Home
              </Link>
              <Link
                to="/shop"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 text-slate-800"
              >
                Shop All Fruits
              </Link>
              <Link
                to="/orders"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 text-slate-800"
              >
                My Orders
              </Link>
              <Link
                to="/addresses"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 text-slate-800"
              >
                Saved Addresses
              </Link>
              <Link
                to="/about"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 text-slate-800"
              >
                About Us
              </Link>
              <Link
                to="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 text-slate-800"
              >
                Contact Us
              </Link>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block mb-2">
                Categories
              </span>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/category/${cat.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-full text-[11px] font-semibold"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              {currentUser ? (
                <div className="flex items-center justify-between">
                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-xs font-bold text-slate-900"
                  >
                    {currentUser.name || currentUser.email} →
                  </Link>
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      logout();
                    }}
                    className="text-xs font-bold text-rose-600"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center py-2.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                  >
                    Login / OTP
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold"
                  >
                    Sign Up
                  </Link>
                </div>
              )}

              <div className="flex justify-between pt-2 text-[11px] font-semibold text-slate-500">
                <Link to="/admin/login" onClick={() => setMobileMenuOpen(false)}>
                  Admin Portal →
                </Link>
                <Link to="/delivery/login" onClick={() => setMobileMenuOpen(false)}>
                  Delivery Partner →
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5 flex items-center justify-around shadow-lg"
      >
        <Link
          to="/"
          className={`flex flex-col items-center py-1 px-3 rounded-xl text-[10px] font-bold ${
            location.pathname === '/' ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          <Home className="w-5 h-5 mb-0.5" />
          <span>Home</span>
        </Link>
        <Link
          to="/shop"
          className={`flex flex-col items-center py-1 px-3 rounded-xl text-[10px] font-bold ${
            location.pathname === '/shop' ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          <LayoutGrid className="w-5 h-5 mb-0.5" />
          <span>Shop</span>
        </Link>
        <Link
          to="/orders"
          className={`flex flex-col items-center py-1 px-3 rounded-xl text-[10px] font-bold ${
            location.pathname.startsWith('/orders') || location.pathname.startsWith('/track')
              ? 'text-emerald-700'
              : 'text-slate-500'
          }`}
        >
          <Package className="w-5 h-5 mb-0.5" />
          <span>Orders</span>
        </Link>
        <Link
          to="/cart"
          className={`relative flex flex-col items-center py-1 px-3 rounded-xl text-[10px] font-bold ${
            location.pathname === '/cart' ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5 mb-0.5" />
            {totalItemCount > 0 && (
              <span className="absolute -top-1 -right-2 bg-amber-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                {totalItemCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </Link>
        <Link
          to={currentUser ? '/profile' : '/login'}
          className={`flex flex-col items-center py-1 px-3 rounded-xl text-[10px] font-bold ${
            location.pathname === '/profile' || location.pathname === '/login'
              ? 'text-emerald-700'
              : 'text-slate-500'
          }`}
        >
          <User className="w-5 h-5 mb-0.5" />
          <span>{currentUser ? 'Profile' : 'Login'}</span>
        </Link>
      </nav>
    </>
  );
};

export default Navbar;
