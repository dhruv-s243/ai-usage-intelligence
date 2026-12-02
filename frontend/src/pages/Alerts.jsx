import React, { useState, useEffect } from 'react';
import {
  BellRing,
  AlertTriangle,
  CheckCircle,
  Plus,
  Trash2,
  ShieldAlert,
  Coins,
  DollarSign,
  Check,
  X
} from 'lucide-react';
import { alertsAPI, providersAPI, projectsAPI } from '../services/api';
import { Modal } from '../components/common/Modal';

export const Alerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [providers, setProviders] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddBudgetModal, setShowAddBudgetModal] = useState(false);

  const [newBudget, setNewBudget] = useState({
    name: '',
    scope: 'GLOBAL',
    target_id: '',
    period: 'MONTHLY',
    spending_limit_usd: 150.0,
    token_limit: 30000000,
    threshold_percent: 80,
    notify_email: false,
    notify_in_app: true
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [alertRes, budgetRes, provRes, projRes] = await Promise.all([
        alertsAPI.listAlerts(),
        alertsAPI.listBudgets(),
        providersAPI.list(),
        projectsAPI.list()
      ]);
      setAlerts(alertRes.data);
      setBudgets(budgetRes.data);
      setProviders(provRes.data);
      setProjects(projRes.data);
    } catch (err) {
      console.error('Failed to load alerts & budgets:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBudget = async (e) => {
    e.preventDefault();
    try {
      await alertsAPI.createBudget(newBudget);
      setShowAddBudgetModal(false);
      setNewBudget({
        name: '',
        scope: 'GLOBAL',
        target_id: '',
        period: 'MONTHLY',
        spending_limit_usd: 150.0,
        token_limit: 30000000,
        threshold_percent: 80,
        notify_email: false,
        notify_in_app: true
      });
      loadData();
    } catch (err) {
      alert('Failed to create budget: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await alertsAPI.markRead(id);
      loadData();
    } catch (err) {
      console.error('Error marking alert as read');
    }
  };

  const handleDeleteBudget = async (id) => {
    if (confirm('Delete this budget?')) {
      try {
        await alertsAPI.deleteBudget(id);
        loadData();
      } catch (err) {
        alert('Error deleting budget');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Usage Alerts & Budgets</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configure consumption thresholds, spending velocity caps, and in-app breach notifications.
          </p>
        </div>
        <button
          onClick={() => setShowAddBudgetModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-blue-500/20 transition"
        >
          <Plus className="w-4 h-4" /> Create Budget Rule
        </button>
      </div>

      {/* Active Budgets Section */}
      <div>
        <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-3">Active Budget Thresholds</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {budgets.map((b) => (
            <div
              key={b.id}
              className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-5 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-sm text-slate-900 dark:text-white">{b.name}</span>
                  <button
                    onClick={() => handleDeleteBudget(b.id)}
                    className="text-slate-400 hover:text-red-500 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2 text-[10px] text-slate-400 font-semibold uppercase tracking-wider mb-3">
                  <span>{b.period}</span>
                  <span>•</span>
                  <span>{b.scope}</span>
                </div>

                {/* Progress */}
                <div className="space-y-1 mb-4">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-500">Current Spend</span>
                    <span className="text-slate-800 dark:text-slate-200">
                      ${b.current_spending_usd.toFixed(2)} / ${(b.spending_limit_usd || 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        b.status === 'EXCEEDED' ? 'bg-red-500' : b.status === 'WARNING' ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(b.percent_consumed, 100)}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400 pt-0.5">
                    <span>Tokens: {b.current_tokens.toLocaleString()}</span>
                    <span className="font-semibold">{b.percent_consumed.toFixed(1)}%</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-darkBorder flex items-center justify-between text-xs">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    b.status === 'EXCEEDED'
                      ? 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400'
                      : b.status === 'WARNING'
                      ? 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400'
                      : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400'
                  }`}
                >
                  Status: {b.status}
                </span>
                <span className="text-slate-400 text-[11px]">Threshold: {b.threshold_percent}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* In-App Notifications Feed */}
      <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-6 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
          Notifications Feed ({alerts.length})
        </h3>

        {alerts.length === 0 ? (
          <div className="text-center py-10 text-xs text-slate-400">
            <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            All budgets within normal operating limits. No active alerts.
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.map((a) => (
              <div
                key={a.id}
                className={`p-4 rounded-xl border flex items-start justify-between gap-4 transition ${
                  a.severity === 'CRITICAL'
                    ? 'bg-red-50/50 dark:bg-red-900/10 border-red-200 dark:border-red-900/30'
                    : a.severity === 'WARNING'
                    ? 'bg-amber-50/50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-900/30'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      a.severity === 'CRITICAL'
                        ? 'text-red-500'
                        : a.severity === 'WARNING'
                        ? 'text-amber-500'
                        : 'text-blue-500'
                    }`}
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">{a.title}</div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{a.message}</div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      {new Date(a.created_at).toLocaleString()} • {a.source || 'Automated Monitor'}
                    </div>
                  </div>
                </div>

                {a.status === 'UNREAD' && (
                  <button
                    onClick={() => handleMarkRead(a.id)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    title="Mark as read"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Budget Modal */}
      <Modal
        isOpen={showAddBudgetModal}
        onClose={() => setShowAddBudgetModal(false)}
        title="Create New AI Usage Budget"
      >
        <form onSubmit={handleCreateBudget} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Budget Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Monthly OpenAI Cap"
              value={newBudget.name}
              onChange={(e) => setNewBudget({ ...newBudget, name: e.target.value })}
              className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Period
              </label>
              <select
                value={newBudget.period}
                onChange={(e) => setNewBudget({ ...newBudget, period: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
              >
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Scope
              </label>
              <select
                value={newBudget.scope}
                onChange={(e) => setNewBudget({ ...newBudget, scope: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
              >
                <option value="GLOBAL">Global (All Tools)</option>
                <option value="PROVIDER">Specific Provider</option>
                <option value="PROJECT">Specific Project</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Spending Limit (USD)
              </label>
              <input
                type="number"
                step="0.01"
                value={newBudget.spending_limit_usd}
                onChange={(e) => setNewBudget({ ...newBudget, spending_limit_usd: Number(e.target.value) })}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Warning Threshold (%)
              </label>
              <input
                type="number"
                min="1"
                max="100"
                value={newBudget.threshold_percent}
                onChange={(e) => setNewBudget({ ...newBudget, threshold_percent: Number(e.target.value) })}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddBudgetModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
            >
              Save Budget
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
