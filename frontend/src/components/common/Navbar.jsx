import React, { useState, useEffect } from 'react';
import {
  Sun,
  Moon,
  Bell,
  ShieldCheck,
  RefreshCw,
  PlusCircle,
  FileUp,
  History,
  Calculator,
  Search,
  Sparkles,
  Layers,
  User,
  ShieldAlert,
  LogOut,
  ChevronDown,
  Menu
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { alertsAPI } from '../../services/api';

export const Navbar = ({ setActivePage, onOpenQuickAction, onToggleMobileMenu }) => {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const [unreadAlerts, setUnreadAlerts] = useState([]);
  const [showAlertMenu, setShowAlertMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const fetchAlerts = async () => {
    try {
      const res = await alertsAPI.listAlerts('UNREAD');
      setUnreadAlerts(res.data);
    } catch (err) {
      console.warn('Failed to load unread alerts');
    }
  };

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="h-16 px-4 sm:px-6 bg-white/90 dark:bg-darkCard/90 backdrop-blur-md border-b border-slate-200 dark:border-darkBorder flex items-center justify-between sticky top-0 z-30 transition-colors duration-200">
      {/* Left side: Mobile Menu + System status */}
      <div className="flex items-center gap-2.5 sm:gap-4">
        {onToggleMobileMenu && (
          <button
            onClick={onToggleMobileMenu}
            className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800/80 px-2.5 sm:px-3.5 py-1.5 rounded-full border border-slate-200/60 dark:border-slate-700/60 shadow-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <ShieldCheck className="w-3.5 h-3.5 text-blue-500" />
          <span className="hidden sm:inline">Live AI Telemetry</span>
          <span className="sm:hidden font-bold">Live AI</span>
          <span className="text-[10px] text-slate-400 font-mono ml-1 hidden md:inline">AES-256 Vault</span>
        </div>

        <div className="hidden lg:flex items-center gap-2 text-xs text-slate-400 dark:text-slate-500">
          <span>MongoDB: <strong className="text-emerald-500">Connected</strong></span>
          <span>•</span>
          <span>Scheduler: <strong className="text-blue-500">Active</strong></span>
        </div>
      </div>

      {/* Right side: Actions, Notifications, Theme, User */}
      <div className="flex items-center gap-2.5">
        {/* Quick Action Button */}
        {onOpenQuickAction && (
          <button
            onClick={onOpenQuickAction}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-blue-500/20 transition-all duration-150 transform hover:scale-[1.02]"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Quick Action</span>
          </button>
        )}

        {/* Refresh button */}
        <button
          onClick={() => window.location.reload()}
          title="Refresh Data"
          className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowAlertMenu(!showAlertMenu);
              setShowUserMenu(false);
            }}
            className="relative p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
          >
            <Bell className="w-4 h-4" />
            {unreadAlerts.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white dark:ring-darkCard animate-pulse"></span>
            )}
          </button>

          {showAlertMenu && (
            <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl shadow-2xl z-50 p-3.5 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-darkBorder pb-2.5 mb-2.5">
                <span className="font-bold text-xs text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-blue-500" />
                  Usage Alerts ({unreadAlerts.length})
                </span>
                <button
                  onClick={() => {
                    setShowAlertMenu(false);
                    setActivePage('alerts');
                  }}
                  className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Manage All
                </button>
              </div>

              {unreadAlerts.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-xs text-slate-400">All budgets within normal operating thresholds</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {unreadAlerts.map((a) => (
                    <div
                      key={a.id}
                      onClick={() => {
                        setShowAlertMenu(false);
                        setActivePage('alerts');
                      }}
                      className="cursor-pointer text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 hover:border-blue-500 transition"
                    >
                      <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${a.severity === 'CRITICAL' ? 'bg-red-500' : 'bg-amber-500'}`}></span>
                        {a.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                        {a.message}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 text-slate-600" />
          )}
        </button>

        {/* User Pill & Interactive Menu */}
        <div className="relative pl-2 border-l border-slate-200 dark:border-darkBorder">
          <button
            onClick={() => {
              setShowUserMenu(!showUserMenu);
              setShowAlertMenu(false);
            }}
            className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition text-left"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-sm">
              {user?.username ? user.username.slice(0, 2).toUpperCase() : 'AI'}
            </div>
            <div className="hidden md:block">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                {user?.full_name || user?.username || 'Dhruv'}
              </div>
              <div className="text-[10px] text-slate-400 dark:text-slate-500 font-medium capitalize">
                {user?.is_admin ? 'Admin' : 'Standard'}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
          </button>

          {/* User Dropdown */}
          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl shadow-2xl z-50 p-2 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-darkBorder mb-1">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  {user?.full_name || user?.username}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {user?.email}
                </div>
              </div>

              <button
                onClick={() => {
                  setShowUserMenu(false);
                  setActivePage('user');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-left"
              >
                <User className="w-4 h-4 text-blue-500" />
                <span>My Profile & Preferences</span>
              </button>

              {user?.is_admin && (
                <button
                  onClick={() => {
                    setShowUserMenu(false);
                    setActivePage('admin');
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/30 transition text-left"
                >
                  <ShieldAlert className="w-4 h-4 text-purple-500" />
                  <span>Admin Management Portal</span>
                </button>
              )}

              <div className="border-t border-slate-100 dark:border-darkBorder my-1"></div>

              <button
                onClick={() => {
                  setShowUserMenu(false);
                  logout();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition text-left"
              >
                <LogOut className="w-4 h-4 text-red-500" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
