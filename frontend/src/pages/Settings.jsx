import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  DollarSign,
  Plus,
  Calendar,
  Layers,
  CheckCircle,
  Database,
  Edit2
} from 'lucide-react';
import { pricingAPI, providersAPI } from '../services/api';
import { Modal } from '../components/common/Modal';

export const Settings = () => {
  const [pricingList, setPricingList] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);

  const [activePricing, setActivePricing] = useState({
    provider_id: 'anthropic',
    model_id: '',
    input_cost_per_m: 3.0,
    output_cost_per_m: 15.0,
    cached_read_cost_per_m: 0.3,
    cached_write_cost_per_m: 3.75,
    notes: 'Updated official rate'
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const [pricingRes, provRes] = await Promise.all([
        pricingAPI.list(),
        providersAPI.list()
      ]);
      setPricingList(pricingRes.data);
      setProviders(provRes.data);
    } catch (err) {
      console.error('Failed to load pricing database:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSavePricing = async (e) => {
    e.preventDefault();
    try {
      await pricingAPI.createOrUpdate(activePricing);
      setShowEditModal(false);
      loadSettings();
    } catch (err) {
      alert('Failed to save pricing: ' + (err.response?.data?.detail || err.message));
    }
  };

  const openEdit = (p) => {
    setActivePricing({
      provider_id: p.provider_id,
      model_id: p.model_id,
      input_cost_per_m: p.input_cost_per_m,
      output_cost_per_m: p.output_cost_per_m,
      cached_read_cost_per_m: p.cached_read_cost_per_m || 0.0,
      cached_write_cost_per_m: p.cached_write_cost_per_m || 0.0,
      notes: p.notes || ''
    });
    setShowEditModal(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Dynamic Pricing Configuration Database</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Maintain configurable per-million token pricing rates with effective dates. Rates are never hardcoded throughout the application.
          </p>
        </div>
        <button
          onClick={() => {
            setActivePricing({
              provider_id: 'anthropic',
              model_id: '',
              input_cost_per_m: 3.0,
              output_cost_per_m: 15.0,
              cached_read_cost_per_m: 0.3,
              cached_write_cost_per_m: 3.75,
              notes: 'New model rate'
            });
            setShowEditModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-blue-500/20 transition"
        >
          <Plus className="w-4 h-4" /> Add / Update Model Rate
        </button>
      </div>

      {/* Pricing Database Table */}
      <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-6 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4 rounded-l-xl">Provider</th>
                <th className="py-3 px-4">Model ID</th>
                <th className="py-3 px-4">Input / 1M ($)</th>
                <th className="py-3 px-4">Output / 1M ($)</th>
                <th className="py-3 px-4">Cache Read / 1M ($)</th>
                <th className="py-3 px-4">Cache Write / 1M ($)</th>
                <th className="py-3 px-4">Effective From</th>
                <th className="py-3 px-4 rounded-r-xl">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-darkBorder">
              {pricingList.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                  <td className="py-3 px-4 font-bold text-slate-900 dark:text-white capitalize">
                    {p.provider_name || p.provider_id}
                  </td>
                  <td className="py-3 px-4 font-mono font-medium text-slate-800 dark:text-slate-200">
                    {p.model_id}
                  </td>
                  <td className="py-3 px-4 font-mono text-blue-500 font-semibold">
                    ${p.input_cost_per_m.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 font-mono text-emerald-500 font-semibold">
                    ${p.output_cost_per_m.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 font-mono text-purple-500 font-semibold">
                    ${p.cached_read_cost_per_m.toFixed(3)}
                  </td>
                  <td className="py-3 px-4 font-mono text-purple-400 font-semibold">
                    ${p.cached_write_cost_per_m.toFixed(3)}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-500">
                    {new Date(p.effective_from).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => openEdit(p)}
                      className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium"
                    >
                      <Edit2 className="w-3 h-3" /> Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Pricing Modal */}
      <Modal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Configure Model Pricing"
      >
        <form onSubmit={handleSavePricing} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Provider
              </label>
              <select
                value={activePricing.provider_id}
                onChange={(e) => setActivePricing({ ...activePricing, provider_id: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
              >
                {providers.map((pr) => (
                  <option key={pr.id} value={pr.id}>{pr.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Model ID / Identifier
              </label>
              <input
                type="text"
                required
                placeholder="e.g. claude-3-7-sonnet"
                value={activePricing.model_id}
                onChange={(e) => setActivePricing({ ...activePricing, model_id: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Input Rate / 1M Tokens ($)
              </label>
              <input
                type="number"
                step="0.001"
                required
                value={activePricing.input_cost_per_m}
                onChange={(e) => setActivePricing({ ...activePricing, input_cost_per_m: Number(e.target.value) })}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Output Rate / 1M Tokens ($)
              </label>
              <input
                type="number"
                step="0.001"
                required
                value={activePricing.output_cost_per_m}
                onChange={(e) => setActivePricing({ ...activePricing, output_cost_per_m: Number(e.target.value) })}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Cached Read / 1M Tokens ($)
              </label>
              <input
                type="number"
                step="0.0001"
                value={activePricing.cached_read_cost_per_m}
                onChange={(e) => setActivePricing({ ...activePricing, cached_read_cost_per_m: Number(e.target.value) })}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Cache Creation / 1M ($)
              </label>
              <input
                type="number"
                step="0.0001"
                value={activePricing.cached_write_cost_per_m}
                onChange={(e) => setActivePricing({ ...activePricing, cached_write_cost_per_m: Number(e.target.value) })}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Pricing Notes / Reference
            </label>
            <input
              type="text"
              placeholder="e.g. Official provider release date pricing"
              value={activePricing.notes}
              onChange={(e) => setActivePricing({ ...activePricing, notes: e.target.value })}
              className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowEditModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
            >
              Save Rate
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
