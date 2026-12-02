import React from 'react';
import {
  LayoutDashboard,
  Cpu,
  BarChart3,
  DollarSign,
  Scale,
  FolderGit2,
  History,
  FileSpreadsheet,
  BellRing,
  Settings,
  Sparkles,
  ShieldAlert,
  User,
  LogOut,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const baseNavItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'providers', label: 'AI Providers', icon: Cpu },
  { id: 'tokens', label: 'Token Analytics', icon: BarChart3 },
  { id: 'cost', label: 'Cost Intelligence', icon: DollarSign },
  { id: 'comparison', label: 'AI Comparison', icon: Scale },
  { id: 'projects', label: 'Project Tracking', icon: FolderGit2 },
  { id: 'sessions', label: 'Session History', icon: History },
  { id: 'reports', label: 'Reports & Export', icon: FileSpreadsheet },
  { id: 'alerts', label: 'Alerts & Budgets', icon: BellRing },
  { id: 'settings', label: 'Pricing Engine', icon: Settings },
];

export const Sidebar = ({ activePage, setActivePage, mobileOpen, setMobileOpen }) => {
  const { user, logout } = useAuth();

  const navItems = [...baseNavItems];

  // Insert Admin Portal if user is administrator
  if (user?.is_admin) {
    navItems.push({
      id: 'admin',
      label: 'Admin Portal',
      icon: ShieldAlert,
      badge: 'Admin'
    });
  }

  // Insert User Profile
  navItems.push({
    id: 'user',
    label: 'My Account',
    icon: User
  });

  const handleNavClick = (id) => {
    setActivePage(id);
    if (setMobileOpen) {
      setMobileOpen(false);
    }
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full justify-between">
      <div className="overflow-y-auto flex-1">
        {/* Brand Header */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200 dark:border-darkBorder">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-sm tracking-tight text-slate-900 dark:text-white leading-none">
                AI Intelligence
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-1">
                Personal Monitoring
              </p>
            </div>
          </div>

          {/* Close button on mobile */}
          {setMobileOpen && (
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation List */}
        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : item.id === 'admin' ? 'text-purple-500' : 'text-slate-400 dark:text-slate-500'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                    isActive ? 'bg-white/20 text-white' : 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* User Status Footnote & Sign Out */}
      <div className="p-4 border-t border-slate-200 dark:border-darkBorder space-y-3 shrink-0">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-700 dark:text-slate-300">FastAPI & Mongo</span>
          <span className="flex items-center gap-1.5 text-emerald-500 font-bold text-[11px]">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Online
          </span>
        </div>

        {/* User Card with Sign Out */}
        <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
          <div
            onClick={() => handleNavClick('user')}
            className="cursor-pointer flex items-center gap-2 max-w-[75%]"
          >
            <div className="w-7 h-7 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
              {user?.username ? user.username.slice(0, 2).toUpperCase() : 'AI'}
            </div>
            <div className="truncate text-left">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate leading-tight">
                {user?.full_name || user?.username}
              </div>
              <div className="text-[10px] text-slate-400 capitalize">
                {user?.is_admin ? 'Admin' : 'Standard'}
              </div>
            </div>
          </div>

          <button
            onClick={logout}
            title="Sign Out"
            className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex w-64 bg-white dark:bg-darkCard border-r border-slate-200 dark:border-darkBorder flex-col justify-between transition-colors duration-200 shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Slide-out Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          {/* Backdrop overlay */}
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileOpen(false)}
          ></div>

          {/* Drawer panel */}
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-darkCard shadow-2xl flex flex-col h-full z-10 animate-in slide-in-from-left duration-200">
            <SidebarContent />
          </div>
        </div>
      )}
    </>
  );
};
