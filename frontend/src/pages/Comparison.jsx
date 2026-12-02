import React, { useState, useEffect } from 'react';
import {
  Scale,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Coins,
  DollarSign,
  Activity,
  Calendar,
  AlertCircle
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
import { comparisonAPI } from '../services/api';

export const Comparison = () => {
  const [comparisonData, setComparisonData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadComparison();
  }, []);

  const loadComparison = async () => {
    setLoading(true);
    try {
      const res = await comparisonAPI.getComparison();
      setComparisonData(res.data);
    } catch (err) {
      console.error('Failed to load comparison:', err);
    } finally {
      setLoading(false);
    }
  };

  const matrix = comparisonData?.comparison_matrix || [];
  const headToHead = comparisonData?.head_to_head || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">AI Assistant & Provider Comparison</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Multi-dimensional benchmark across token intensity, request velocity, cost efficiency, and session depth.
        </p>
      </div>

      {/* Fairness & Neutrality Alert */}
      <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-600 dark:text-slate-300">
          <span className="font-semibold text-slate-900 dark:text-white">Fair Analytical Comparison:</span> Token consumption and cost metrics reflect usage volume and workload characteristics, not inherent model capability or intelligence. High token counts may indicate complex code generation, automated agentic loops, or lengthy conversation contexts.
        </div>
      </div>

      {/* Head to Head Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {Object.entries(headToHead).map(([key, pair]) => {
          const a = pair.provider_a;
          const b = pair.provider_b;
          return (
            <div
              key={key}
              className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-6 shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-darkBorder pb-3 mb-4">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">{pair.label}</h3>
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Head-to-Head</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Provider A */}
                <div className="p-3 bg-blue-50/50 dark:bg-blue-900/10 rounded-xl border border-blue-100 dark:border-blue-900/30">
                  <div className="text-xs font-bold text-blue-600 dark:text-blue-400 truncate">
                    {a.provider_name}
                  </div>
                  <div className="mt-2 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400 text-[11px]">Tokens:</span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{a.total_tokens.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 text-[11px]">Cost:</span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200">${a.estimated_cost?.toFixed(3) || '0.000'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 text-[11px]">Requests:</span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{a.total_requests}</span>
                    </div>
                  </div>
                </div>

                {/* Provider B */}
                <div className="p-3 bg-purple-50/50 dark:bg-purple-900/10 rounded-xl border border-purple-100 dark:border-purple-900/30">
                  <div className="text-xs font-bold text-purple-600 dark:text-purple-400 truncate">
                    {b.provider_name}
                  </div>
                  <div className="mt-2 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400 text-[11px]">Tokens:</span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{b.total_tokens.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 text-[11px]">Cost:</span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200">${b.estimated_cost?.toFixed(3) || '0.000'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 text-[11px]">Requests:</span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{b.total_requests}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Comparison Matrix Bar Chart */}
      <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-6 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-1">
          Cross-Provider Token & Request Volume
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
          Aggregate token volume alongside recorded interaction frequency
        </p>

        {matrix.length === 0 ? (
          <div className="h-72 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
            No provider comparison data recorded yet.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={matrix} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="provider_name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                />
                <Legend verticalAlign="top" height={36} iconType="circle" />
                <Bar dataKey="total_tokens" name="Total Tokens" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="cached_tokens" name="Cached Tokens" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Full Comparison Table */}
      <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-6 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
          All Connected AI Tools Benchmark
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4 rounded-l-xl">AI Assistant</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Total Tokens</th>
                <th className="py-3 px-4">Requests</th>
                <th className="py-3 px-4">Est. Cost</th>
                <th className="py-3 px-4">Avg Cost / Req</th>
                <th className="py-3 px-4">Avg Tokens / Sess</th>
                <th className="py-3 px-4">Top Model</th>
                <th className="py-3 px-4 rounded-r-xl">Active Days</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-darkBorder">
              {matrix.map((row) => (
                <tr key={row.provider_id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                  <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                    {row.provider_name}
                  </td>
                  <td className="py-3 px-4 text-slate-500 text-[11px] uppercase tracking-wider">
                    {row.provider_type}
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-blue-500">
                    {row.total_tokens.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-mono">{row.total_requests}</td>
                  <td className="py-3 px-4 font-mono font-semibold text-emerald-500">
                    ${row.estimated_cost.toFixed(4)}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-500">
                    ${row.avg_cost_per_request.toFixed(5)}
                  </td>
                  <td className="py-3 px-4 font-mono">
                    {row.avg_tokens_per_session.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-400">
                    {row.most_used_model}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">
                    {row.active_days} days
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
