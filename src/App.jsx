import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider, useData } from './context/DataContext';
import { CartProvider } from './context/CartContext';
import { NotificationProvider } from './context/NotificationContext';
import LoadingSpinner from './components/common/LoadingSpinner';

// Layouts
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import AdminSidebar from './components/admin/AdminSidebar';
import DeliveryNavShell from './components/delivery/DeliveryNavShell';

// Eager Core Customer Pages
import HomePage from './pages/customer/HomePage';
import ShopPage from './pages/customer/ShopPage';

// Lazy-loaded Customer Pages
const ProductDetailPage = lazy(() => import('./pages/customer/ProductDetailPage'));
const CartPage = lazy(() => import('./pages/customer/CartPage'));
const CheckoutPage = lazy(() => import('./pages/customer/CheckoutPage'));
const PaymentSuccessPage = lazy(() => import('./pages/customer/PaymentSuccessPage'));
const PaymentFailedPage = lazy(() => import('./pages/customer/PaymentFailedPage'));
const OrderConfirmationPage = lazy(() => import('./pages/customer/OrderConfirmationPage'));
const MyOrdersPage = lazy(() => import('./pages/customer/MyOrdersPage'));
const OrderDetailPage = lazy(() => import('./pages/customer/OrderDetailPage'));
const TrackOrderPage = lazy(() => import('./pages/customer/TrackOrderPage'));
const WishlistPage = lazy(() => import('./pages/customer/WishlistPage'));
const AddressesPage = lazy(() => import('./pages/customer/AddressesPage'));
const ProfilePage = lazy(() => import('./pages/customer/ProfilePage'));
const LoginPage = lazy(() => import('./pages/customer/LoginPage'));
const SignupPage = lazy(() => import('./pages/customer/SignupPage'));
const AboutPage = lazy(() => import('./pages/customer/AboutPage'));
const ContactPage = lazy(() => import('./pages/customer/ContactPage'));

// Lazy-loaded Admin Pages
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage'));
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage'));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'));
const AdminPaymentsPage = lazy(() => import('./pages/admin/AdminPaymentsPage'));
const AdminSalesPage = lazy(() => import('./pages/admin/AdminSalesPage'));
const AdminCouponsPage = lazy(() => import('./pages/admin/AdminCouponsPage'));
const AdminDeliveryPage = lazy(() => import('./pages/admin/AdminDeliveryPage'));
const AdminCustomersPage = lazy(() => import('./pages/admin/AdminCustomersPage'));
const AdminBrandPage = lazy(() => import('./pages/admin/AdminBrandPage'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));

// Lazy-loaded Delivery Partner Pages
const DeliveryLoginPage = lazy(() => import('./pages/delivery/DeliveryLoginPage'));
const DeliveryDashboardPage = lazy(() => import('./pages/delivery/DeliveryDashboardPage'));
const DeliveryOrdersPage = lazy(() => import('./pages/delivery/DeliveryOrdersPage'));
const DeliveryTrackPage = lazy(() => import('./pages/delivery/DeliveryTrackPage'));
const DeliveryHistoryPage = lazy(() => import('./pages/delivery/DeliveryHistoryPage'));

const PageLoader = () => (
  <div className="min-h-[50vh] flex items-center justify-center">
    <LoadingSpinner size="lg" text="Loading ASHWATH Fresh..." />
  </div>
);

const CustomerLayout = () => {
  const { settings } = useData();
  const phoneDigits = (settings.phone || '9346763478').replace(/\D/g, '');
  const whatsappNumber = phoneDigits.length === 10 ? `91${phoneDigits}` : phoneDigits;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <a
        href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent('Hello ASHWATH Fresh')}`}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat with ASHWATH Fresh on WhatsApp"
        title="WhatsApp Support"
        className="fixed bottom-20 md:bottom-5 right-4 z-30 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-emerald-900/25 transition-transform hover:scale-105 hover:bg-[#1ebe5d]"
      >
        <MessageCircle className="h-6 w-6 sm:h-7 sm:w-7 fill-white/10" />
      </a>
    </div>
  );
};

const ProtectedAdminRoute = () => {
  const { currentUser, isAdmin, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!currentUser || !isAdmin) return <Navigate to="/admin/login" replace />;
  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-800">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
};

const ProtectedDeliveryRoute = () => {
  const { currentUser, isDeliveryPartner, isAdmin, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!currentUser || (!isDeliveryPartner && !isAdmin)) {
    return <Navigate to="/delivery/login" replace />;
  }
  return (
    <DeliveryNavShell>
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </DeliveryNavShell>
  );
};

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <DataProvider>
          <NotificationProvider>
            <CartProvider>
              <Router>
                <Suspense fallback={<PageLoader />}>
                  <Routes>
                    {/* Customer Routes */}
                    <Route element={<CustomerLayout />}>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/shop" element={<ShopPage />} />
                      <Route path="/category/:slug" element={<ShopPage />} />
                      <Route path="/fruits" element={<ShopPage category="Fresh Fruits" />} />
                      <Route path="/vegetables" element={<ShopPage category="Seasonal Fruits" />} />
                      <Route path="/palakova" element={<ShopPage category="Special Products" />} />
                      <Route path="/product/:slug" element={<ProductDetailPage />} />
                      <Route path="/cart" element={<CartPage />} />
                      <Route path="/checkout" element={<CheckoutPage />} />
                      <Route path="/payment/success" element={<PaymentSuccessPage />} />
                      <Route path="/payment/failed" element={<PaymentFailedPage />} />
                      <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />
                      <Route path="/orders" element={<MyOrdersPage />} />
                      <Route path="/my-orders" element={<MyOrdersPage />} />
                      <Route path="/orders/:orderId" element={<OrderDetailPage />} />
                      <Route path="/track/:orderId" element={<TrackOrderPage />} />
                      <Route path="/wishlist" element={<WishlistPage />} />
                      <Route path="/profile" element={<ProfilePage />} />
                      <Route path="/addresses" element={<AddressesPage />} />
                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/signup" element={<SignupPage />} />
                      <Route path="/about" element={<AboutPage />} />
                      <Route path="/contact" element={<ContactPage />} />
                    </Route>

                    {/* Admin Routes */}
                    <Route path="/admin/login" element={<AdminLoginPage />} />
                    <Route element={<ProtectedAdminRoute />}>
                      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
                      <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                      <Route path="/admin/products" element={<AdminProductsPage />} />
                      <Route path="/admin/categories" element={<AdminCategoriesPage />} />
                      <Route path="/admin/orders" element={<AdminOrdersPage />} />
                      <Route path="/admin/payments" element={<AdminPaymentsPage />} />
                      <Route path="/admin/sales" element={<AdminSalesPage />} />
                      <Route path="/admin/coupons" element={<AdminCouponsPage />} />
                      <Route path="/admin/delivery" element={<AdminDeliveryPage />} />
                      <Route path="/admin/customers" element={<AdminCustomersPage />} />
                      <Route path="/admin/brand" element={<AdminBrandPage />} />
                      <Route path="/admin/settings" element={<AdminSettingsPage />} />
                    </Route>

                    {/* Delivery Partner Routes */}
                    <Route path="/delivery/login" element={<DeliveryLoginPage />} />
                    <Route element={<ProtectedDeliveryRoute />}>
                      <Route path="/delivery" element={<Navigate to="/delivery/dashboard" replace />} />
                      <Route path="/delivery/dashboard" element={<DeliveryDashboardPage />} />
                      <Route path="/delivery/orders" element={<DeliveryOrdersPage />} />
                      <Route path="/delivery/track/:orderId" element={<DeliveryTrackPage />} />
                      <Route path="/delivery/history" element={<DeliveryHistoryPage />} />
                    </Route>

                    {/* Fallback */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </Router>
            </CartProvider>
          </NotificationProvider>
        </DataProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
