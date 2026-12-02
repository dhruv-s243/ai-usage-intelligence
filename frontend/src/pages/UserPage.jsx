import React, { useState, useEffect } from 'react';
import {
  User,
  Mail,
  Shield,
  Coins,
  DollarSign,
  Key,
  Lock,
  Globe,
  Palette,
  CheckCircle2,
  Copy,
  Terminal,
  Save,
  Check
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { authAPI } from '../services/api';

export const UserPage = () => {
  const { user, token } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Profile Form
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [currency, setCurrency] = useState(user?.currency || 'USD');
  const [timezone, setTimezone] = useState(user?.timezone || 'UTC');
  const [profileMsg, setProfileMsg] = useState('');

  // Password Form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMsg, setPwMsg] = useState({ text: '', isError: false });

  const [copiedToken, setCopiedToken] = useState(false);

  useEffect(() => {
    loadUserStats();
  }, []);

  const loadUserStats = async () => {
    setLoading(true);
    try {
      const res = await authAPI.getUserStats();
      setStats(res.data);
    } catch (err) {
      console.warn('Failed to load user stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      await authAPI.updateProfile({
        full_name: fullName,
        currency: currency,
        timezone: timezone,
        theme: theme
      });
      setProfileMsg('Profile preferences updated successfully!');
      setTimeout(() => setProfileMsg(''), 3000);
    } catch (err) {
      alert('Failed to update profile: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setPwMsg({ text: 'New passwords do not match', isError: true });
      return;
    }
    try {
      await authAPI.changePassword({
        current_password: currentPassword,
        new_password: newPassword
      });
      setPwMsg({ text: 'Password changed successfully!', isError: false });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setPwMsg({ text: '', isError: false }), 3000);
    } catch (err) {
      setPwMsg({
        text: err.response?.data?.detail || 'Failed to change password',
        isError: true
      });
    }
  };

  const handleCopyToken = () => {
    if (token) {
      navigator.clipboard.writeText(token);
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2000);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* User Hero Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 text-white font-extrabold text-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              {user?.username ? user.username.slice(0, 2).toUpperCase() : 'AI'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                  {fullName || user?.username}
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    user?.is_admin
                      ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                      : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                  }`}
                >
                  {user?.is_admin ? 'ADMINISTRATOR' : 'STANDARD USER'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                <span>@{user?.username}</span>
                <span>•</span>
                <span>{user?.email}</span>
                <span>•</span>
                <span>Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'Active'}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Personal Lifetime Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">My Lifetime Tokens</span>
            <Coins className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-2 font-mono">
            {(stats?.total_tokens || 0).toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Across all models</div>
        </div>

        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">My Total Spending</span>
            <DollarSign className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-2 font-mono">
            ${(stats?.total_cost || 0).toFixed(4)}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Estimated via pricing DB</div>
        </div>

        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">My Sessions</span>
            <Terminal className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-xl font-extrabold text-purple-600 dark:text-purple-400 mt-2 font-mono">
            {stats?.total_sessions || 0}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Completed AI sessions</div>
        </div>

        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Active Projects</span>
            <Globe className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-2 font-mono">
            {stats?.total_projects || 0}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Tracked initiatives</div>
        </div>
      </div>

      {/* Main Settings Grid: Profile & Security */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile & Preferences Form */}
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-3xl p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-2">
            <User className="w-4 h-4 text-blue-500" />
            Profile & Display Preferences
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Personalize your display name, preferred currency, and timezone.
          </p>

          {profileMsg && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              {profileMsg}
            </div>
          )}

          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Full Display Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Default Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="INR">INR (₹)</option>
                  <option value="JPY">JPY (¥)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Preferred Timezone
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
                >
                  <option value="UTC">UTC (Universal)</option>
                  <option value="America/New_York">Eastern Time (EST/EDT)</option>
                  <option value="America/Los_Angeles">Pacific Time (PST/PDT)</option>
                  <option value="Europe/London">London (GMT/BST)</option>
                  <option value="Asia/Kolkata">India (IST +05:30)</option>
                  <option value="Asia/Tokyo">Tokyo (JST +09:00)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Visual Theme
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (theme !== 'dark') toggleTheme();
                  }}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition ${
                    theme === 'dark'
                      ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Dark Mode
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (theme !== 'light') toggleTheme();
                  }}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold border transition ${
                    theme === 'light'
                      ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Light Mode
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full mt-2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 transition flex items-center justify-center gap-2"
            >
              <Save className="w-3.5 h-3.5" />
              Save Profile Preferences
            </button>
          </form>
        </div>

        {/* Security & Password Form */}
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-3xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-2">
              <Lock className="w-4 h-4 text-purple-500" />
              Account Security & Password
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
              Update your account password with standard bcrypt verification.
            </p>

            {pwMsg.text && (
              <div
                className={`mb-4 p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                  pwMsg.isError
                    ? 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-600 dark:text-red-400'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {pwMsg.isError ? <Lock className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                {pwMsg.text}
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="Minimum 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="Repeat new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-500/20 transition flex items-center justify-center gap-2"
              >
                <Lock className="w-3.5 h-3.5" />
                Update Password
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Developer API & Webhook Token */}
      <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-3xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Key className="w-4 h-4 text-emerald-500" />
              Personal Ingestion Token & CLI Webhook
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Use your personal bearer token to stream AI usage events directly from CLI scripts, CI/CD, or automated workflows.
            </p>
          </div>
          <button
            onClick={handleCopyToken}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition"
          >
            {copiedToken ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedToken ? 'Copied!' : 'Copy Token'}
          </button>
        </div>

        <div className="p-3.5 bg-slate-900 rounded-2xl text-xs font-mono text-slate-300 border border-slate-800 overflow-x-auto">
          <div className="text-slate-500 mb-1"># Ingest usage record via cURL</div>
          <span className="text-pink-400">curl</span> -X POST http://127.0.0.1:8000/api/import/manual \<br />
          &nbsp;&nbsp;-H <span className="text-emerald-400">"Authorization: Bearer {token ? `${token.slice(0, 20)}...` : 'TOKEN'}"</span> \<br />
          &nbsp;&nbsp;-H <span className="text-emerald-400">"Content-Type: application/json"</span> \<br />
          &nbsp;&nbsp;-d '{`{"provider_id": "anthropic", "model_id": "claude-3-5-sonnet", "input_tokens": 5200, "output_tokens": 1400}`}'
        </div>
      </div>
    </div>
  );
};
