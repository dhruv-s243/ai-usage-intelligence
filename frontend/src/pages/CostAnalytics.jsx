import React, { useState, useEffect } from 'react';
import {
  DollarSign,
  Calculator,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  Percent,
  CheckCircle,
  HelpCircle
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { costAPI, pricingAPI } from '../services/api';

export const CostAnalytics = () => {
  const [costSummary, setCostSummary] = useState(null);
  const [providerCosts, setProviderCosts] = useState([]);
  const [modelCosts, setModelCosts] = useState([]);
  const [modelsPricing, setModelsPricing] = useState([]);
  const [loading, setLoading] = useState(true);

  // Cost Simulator State
  const [simModel, setSimModel] = useState('');
  const [simInputTokens, setSimInputTokens] = useState(10000);
  const [simOutputTokens, setSimOutputTokens] = useState(2500);
  const [simCachedTokens, setSimCachedTokens] = useState(4000);
  const [simResult, setSimResult] = useState(null);

  useEffect(() => {
    loadCostData();
  }, []);

  const loadCostData = async () => {
    setLoading(true);
    try {
      const [sumRes, provRes, modRes, pricingRes] = await Promise.all([
        costAPI.getSummary(30),
        costAPI.getByProvider(30),
        costAPI.getByModel(30),
        pricingAPI.list()
      ]);
      setCostSummary(sumRes.data);
      setProviderCosts(provRes.data);
      setModelCosts(modRes.data);
      setModelsPricing(pricingRes.data);
      if (pricingRes.data.length > 0) {
        setSimModel(pricingRes.data[0].model_id);
      }
    } catch (err) {
      console.error('Failed to load cost data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRunSimulation = async (e) => {
    e.preventDefault();
    if (!simModel) return;
    try {
      const res = await costAPI.estimate({
        model_id: simModel,
        input_tokens: simInputTokens,
        output_tokens: simOutputTokens,
        cached_input_tokens: simCachedTokens
      });
      setSimResult(res.data);
    } catch (err) {
      console.error('Simulation failed:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">AI Cost Intelligence</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Dynamic cost calculation engine with tiered pricing, cache savings, and real-time expenditure projection.
        </p>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Estimated Cost (30d)</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
            ${costSummary?.total_estimated_cost ? costSummary.total_estimated_cost.toFixed(4) : '0.0000'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">From dynamic model pricing DB</div>
        </div>

        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Actual Billed Amount</div>
          <div className="text-2xl font-bold text-emerald-500 mt-2">
            ${costSummary?.total_actual_billed ? costSummary.total_actual_billed.toFixed(4) : '0.0000'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">From provider invoice imports</div>
        </div>

        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Daily Average Spend</div>
          <div className="text-2xl font-bold text-blue-500 mt-2">
            ${costSummary?.daily_average_cost ? costSummary.daily_average_cost.toFixed(4) : '0.0000'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Average per calendar day</div>
        </div>

        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-5">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Projected Monthly Spend</div>
          <div className="text-2xl font-bold text-purple-500 mt-2">
            ${costSummary?.projected_monthly_cost ? costSummary.projected_monthly_cost.toFixed(2) : '0.00'}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Estimated at current velocity</div>
        </div>
      </div>

      {/* Provider Cost Breakdown Chart & Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Model Cost Bar Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-6 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
            Cost by AI Model
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
            Expenditure breakdown across distinct models
          </p>

          {modelCosts.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
              No model expenditure data recorded yet.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={modelCosts} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                  <XAxis type="number" stroke="#94a3b8" fontSize={11} tickFormatter={(v) => `$${v}`} />
                  <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={11} width={120} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      borderColor: '#334155',
                      borderRadius: '0.75rem',
                      color: '#fff',
                      fontSize: '12px'
                    }}
                    formatter={(val) => [`$${Number(val).toFixed(4)}`, 'Cost']}
                  />
                  <Bar dataKey="calculated_cost" name="Calculated Cost" fill="#3B82F6" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Live Cost Simulator */}
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <Calculator className="w-5 h-5 text-blue-500" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">What-If Cost Simulator</h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Test custom token workloads against live pricing models.
          </p>

          <form onSubmit={handleRunSimulation} className="space-y-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Select Model
              </label>
              <select
                value={simModel}
                onChange={(e) => setSimModel(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
              >
                {modelsPricing.map((m) => (
                  <option key={m.id} value={m.model_id}>
                    {m.model_name || m.model_id} (${m.input_cost_per_m}/1M in, ${m.output_cost_per_m}/1M out)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Input Tokens (Prompt)
              </label>
              <input
                type="number"
                value={simInputTokens}
                onChange={(e) => setSimInputTokens(Number(e.target.value))}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Output Tokens (Generation)
              </label>
              <input
                type="number"
                value={simOutputTokens}
                onChange={(e) => setSimOutputTokens(Number(e.target.value))}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Cached Read Tokens
              </label>
              <input
                type="number"
                value={simCachedTokens}
                onChange={(e) => setSimCachedTokens(Number(e.target.value))}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none font-mono"
              />
            </div>

            <button
              type="submit"
              className="w-full mt-2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition shadow-md shadow-blue-500/20"
            >
              Calculate Estimated Cost
            </button>
          </form>

          {simResult && (
            <div className="mt-4 p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/40">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Total Simulation Result:</div>
              <div className="text-xl font-bold text-blue-600 dark:text-blue-400 font-mono mt-0.5">
                ${simResult.estimated_cost_usd.toFixed(6)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
