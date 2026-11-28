import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ClipboardList, History, LogOut, Truck, Store } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const DeliveryNavShell = ({ children }: { children: React.ReactNode }) => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  const navItems = [
    { name: 'Dashboard', path: '/delivery/dashboard', icon: LayoutDashboard },
    { name: 'Assigned Orders', path: '/delivery/orders', icon: ClipboardList },
    { name: 'History', path: '/delivery/history', icon: History },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      {/* Sidebar / Top Header */}
      <aside className="w-full md:w-64 bg-emerald-950 text-white p-4 flex flex-col justify-between shrink-0">
        <div className="space-y-5">
          <div className="flex items-center justify-between md:justify-start gap-3 border-b border-emerald-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 bg-amber-400 text-emerald-950 rounded-xl flex items-center justify-center font-black">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-black">ASHWATH Rider</h2>
                <span className="text-[10px] text-emerald-300 font-semibold block">
                  {currentUser?.name || 'Delivery Partner'}
                </span>
              </div>
            </div>
          </div>

          <nav className="flex md:flex-col gap-1.5 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-emerald-200 hover:bg-emerald-900'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:flex flex-col gap-2 pt-4 border-t border-emerald-800">
          <button
            onClick={() => navigate('/')}
            className="w-full py-2 px-3 bg-emerald-900 hover:bg-emerald-800 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
          >
            <Store className="w-3.5 h-3.5" /> Storefront
          </button>
          <button
            onClick={() => {
              logout();
              navigate('/delivery/login');
            }}
            className="w-full py-2 px-3 bg-rose-950/60 hover:bg-rose-900 text-rose-200 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-4 sm:p-6 pb-20">{children}</main>
    </div>
  );
};

export default DeliveryNavShell;
