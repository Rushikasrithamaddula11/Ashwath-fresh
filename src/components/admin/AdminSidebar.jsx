import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Layers,
  ClipboardList,
  BarChart3,
  Users,
  Image,
  Settings,
  LogOut,
  Store,
  Database,
  CreditCard,
  Tag,
  Truck,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import BrandLogo from '../common/BrandLogo';

export const AdminSidebar = () => {
  const { logout } = useAuth();
  const { settings, triggerSeedDatabase } = useData();
  const toast = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Products', path: '/admin/products', icon: ShoppingBag },
    { name: 'Categories', path: '/admin/categories', icon: Layers },
    { name: 'Orders', path: '/admin/orders', icon: ClipboardList },
    { name: 'Payments', path: '/admin/payments', icon: CreditCard },
    { name: 'Sales Reports', path: '/admin/sales', icon: BarChart3 },
    { name: 'Coupons', path: '/admin/coupons', icon: Tag },
    { name: 'Delivery Partners', path: '/admin/delivery', icon: Truck },
    { name: 'Customers', path: '/admin/customers', icon: Users },
    { name: 'Brand & Logo', path: '/admin/brand', icon: Image },
    { name: 'Store Settings', path: '/admin/settings', icon: Settings },
  ];

  const handleSeed = async () => {
    if (window.confirm('Seed default fruits, categories, coupons, delivery partners & settings?')) {
      const res = await triggerSeedDatabase();
      toast?.success(res?.message || 'Database seeded successfully!');
    }
  };

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="space-y-5">
        <div className="flex items-center justify-between px-2 py-3 border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <BrandLogo
              src={settings.logoUrl}
              alt={settings.storeName || 'Ashwath Fresh'}
              className="h-10 w-10 rounded-xl bg-white p-1"
            />
            <div>
              <span className="text-xs font-black text-white block">ASHWATH FRESH</span>
              <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider block">
                Admin Suite
              </span>
            </div>
          </div>
          <button onClick={() => setMobileOpen(false)} className="lg:hidden text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 pt-4 border-t border-slate-800 mt-4">
        <button
          onClick={handleSeed}
          className="w-full py-2 px-3 bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold rounded-xl flex items-center justify-center space-x-2 border border-amber-500/20"
        >
          <Database className="w-3.5 h-3.5" />
          <span>Seed Database</span>
        </button>
        <button
          onClick={() => navigate('/')}
          className="w-full py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl flex items-center justify-center space-x-2"
        >
          <Store className="w-3.5 h-3.5" />
          <span>Customer Store</span>
        </button>
        <button
          onClick={() => {
            logout();
            navigate('/admin/login');
          }}
          className="w-full py-2 px-3 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 text-xs font-semibold rounded-xl flex items-center justify-center space-x-2 border border-rose-800/30"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Admin Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="lg:hidden fixed top-0 inset-x-0 z-40 bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800">
        <span className="text-xs font-black tracking-wide">ASHWATH FRESH • ADMIN</span>
        <button onClick={() => setMobileOpen(true)} className="p-1.5 bg-slate-800 rounded-lg">
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-slate-950/70 flex">
          <aside className="w-64 bg-slate-900 text-slate-300 min-h-screen p-4 overflow-y-auto">
            {sidebarContent}
          </aside>
          <div className="flex-1" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-slate-900 text-slate-300 min-h-screen p-4 border-r border-slate-800 shrink-0">
        {sidebarContent}
      </aside>
    </>
  );
};

export default AdminSidebar;
