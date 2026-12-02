import React, { useState, useEffect, useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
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
import { analyticsAPI, providersAPI, projectsAPI } from '../services/api';

const CustomTokenTooltip = ({ active, payload }) => {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl p-3 shadow-xl text-xs text-white space-y-1.5 min-w-[200px]">
      <div className="font-bold text-slate-100 border-b border-slate-800 pb-1.5">
        <div className="font-mono">{item.model_id}</div>
        <div className="text-[10px] text-slate-400 font-normal capitalize">
          {item.provider_id} • {new Date(item.timestamp).toLocaleString()}
        </div>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-blue-400">Input Tokens:</span>
        <span className="font-mono font-semibold">{(item.input_tokens || 0).toLocaleString()}</span>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-emerald-400">Output Tokens:</span>
        <span className="font-mono font-semibold">{(item.output_tokens || 0).toLocaleString()}</span>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-purple-400">Cached Tokens:</span>
        <span className="font-mono font-semibold">{(item.cached_input_tokens || 0).toLocaleString()}</span>
      </div>
      <div className="flex justify-between gap-4 pt-1 border-t border-slate-800">
        <span className="text-amber-400">Est. Cost:</span>
        <span className="font-mono font-bold">${Number(item.calculated_cost || 0).toFixed(5)}</span>
      </div>
    </div>
  );
};

export const TokenAnalytics = () => {
  const [summary, setSummary] = useState(null);
  const [records, setRecords] = useState([]);
  const [providers, setProviders] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedProvider, setSelectedProvider] = useState('');
  const [selectedProject, setSelectedProject] = useState('');
  const [days, setDays] = useState(30);

  useEffect(() => {
    loadFilters();
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [selectedProvider, selectedProject, days]);

  const loadFilters = async () => {
    try {
      const [provRes, projRes] = await Promise.all([
        providersAPI.list(),
        projectsAPI.list()
      ]);
      setProviders(provRes.data);
      setProjects(projRes.data);
    } catch (err) {
      console.error('Filter loading failed:', err);
    }
  };

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      const filters = {};
      if (selectedProvider) filters.provider_id = selectedProvider;
      if (selectedProject) filters.project_id = selectedProject;
      if (days > 0) {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        filters.start_date = startDate.toISOString();
      }

      const res = await analyticsAPI.getTokens(filters);
      setSummary(res.data.summary);
      setRecords(res.data.records || []);
    } catch (err) {
      console.error('Analytics loading failed:', err);
    } finally {
      setLoading(false);
    }
  };

  // Prepare distinct X-axis labels so duplicate model_ids don't collide in Recharts
  const chartData = useMemo(() => {
    return records.slice(-25).map((r, idx) => {
      const d = new Date(r.timestamp);
      const shortDate = `${d.getMonth() + 1}/${d.getDate()}`;
      return {
        ...r,
        input_tokens: r.input_tokens || 0,
        output_tokens: r.output_tokens || 0,
        cached_input_tokens: r.cached_input_tokens || 0,
        chart_label: `${shortDate} #${idx + 1}`
      };
    });
  }, [records]);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Token Analytics Engine</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Deep granular telemetry for prompt, completion, and cache tokens across models and sessions.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Date Range Filter */}
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="text-xs px-3 py-2 rounded-xl bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder text-slate-700 dark:text-slate-200 outline-none"
          >
            <option value={7}>Last 7 Days</option>
            <option value={30}>Last 30 Days</option>
            <option value={90}>Last 90 Days</option>
            <option value={0}>All Time</option>
          </select>

          {/* Provider Filter */}
          <select
            value={selectedProvider}
            onChange={(e) => setSelectedProvider(e.target.value)}
            className="text-xs px-3 py-2 rounded-xl bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder text-slate-700 dark:text-slate-200 outline-none"
          >
            <option value="">All AI Providers</option>
            {providers.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>

          {/* Project Filter */}
          <select
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
            className="text-xs px-3 py-2 rounded-xl bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder text-slate-700 dark:text-slate-200 outline-none"
          >
            <option value="">All Projects</option>
            {projects.map((pr) => (
              <option key={pr.id} value={pr.id}>{pr.name}</option>
            ))}
          </select>

          {/* Reset button */}
          {(selectedProvider || selectedProject || days !== 30) && (
            <button
              onClick={() => {
                setSelectedProvider('');
                setSelectedProject('');
                setDays(30);
              }}
              className="text-xs px-3 py-2 text-blue-600 dark:text-blue-400 hover:underline font-medium"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Metrics Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-400">Total Tokens</div>
          <div className="text-base font-bold text-slate-900 dark:text-white mt-1">
            {summary?.total_tokens ? summary.total_tokens.toLocaleString() : '0'}
          </div>
        </div>
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-400">Input (Prompt)</div>
          <div className="text-base font-bold text-blue-500 mt-1">
            {summary?.input_tokens ? summary.input_tokens.toLocaleString() : '0'}
          </div>
        </div>
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-400">Output (Gen)</div>
          <div className="text-base font-bold text-emerald-500 mt-1">
            {summary?.output_tokens ? summary.output_tokens.toLocaleString() : '0'}
          </div>
        </div>
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-400">Cached Tokens</div>
          <div className="text-base font-bold text-purple-500 mt-1">
            {summary?.cached_input_tokens ? summary.cached_input_tokens.toLocaleString() : '0'}
          </div>
        </div>
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-400">Avg / Request</div>
          <div className="text-base font-bold text-amber-500 mt-1">
            {summary?.avg_tokens_per_request ? summary.avg_tokens_per_request.toLocaleString() : '0'}
          </div>
        </div>
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-xl p-4">
          <div className="text-[11px] font-medium text-slate-400">Calculated Cost</div>
          <div className="text-base font-bold text-rose-500 mt-1">
            ${summary?.total_cost ? summary.total_cost.toFixed(4) : '0.0000'}
          </div>
        </div>
      </div>

      {/* Token Distribution Bar Chart */}
      <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Request Token Breakdown
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Input vs Output vs Cached tokens across latest recorded interactions (hover bars for details)
            </p>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Showing {chartData.length} of {records.length} requests
          </span>
        </div>

        {loading && records.length === 0 ? (
          <div className="h-72 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : chartData.length === 0 ? (
          <div className="h-72 flex flex-col items-center justify-center text-center border border-dashed border-slate-200 dark:border-slate-700/70 rounded-xl p-6">
            <BarChart3 className="w-10 h-10 text-slate-400 dark:text-slate-600 mb-3" />
            <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              No Token Usage Data Recorded Yet
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mt-1">
              No interactions matched the active filters. Try resetting filters or use <strong>Quick Action</strong> in the top bar to import CSV/JSON reports or scan local logs.
            </p>
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="chart_label" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v)} />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                  content={<CustomTokenTooltip />}
                />
                <Legend verticalAlign="top" height={36} iconType="circle" />
                <Bar dataKey="input_tokens" name="Input Tokens" stackId="a" fill="#3B82F6" radius={[0, 0, 0, 0]} />
                <Bar dataKey="output_tokens" name="Output Tokens" stackId="a" fill="#10B981" radius={[0, 0, 0, 0]} />
                <Bar dataKey="cached_input_tokens" name="Cached Tokens" stackId="a" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Raw Records Table */}
      <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Recent Usage Records</h3>
          <span className="text-xs text-slate-400">Displaying latest {Math.min(records.length, 15)} of {records.length} events</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4 rounded-l-xl">Timestamp</th>
                <th className="py-3 px-4">Provider</th>
                <th className="py-3 px-4">Model</th>
                <th className="py-3 px-4">Input</th>
                <th className="py-3 px-4">Output</th>
                <th className="py-3 px-4">Cached</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">Cost (USD)</th>
                <th className="py-3 px-4 rounded-r-xl">Authenticity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-darkBorder">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-8 text-center text-slate-400 italic">
                    No usage records found for the selected filters.
                  </td>
                </tr>
              ) : (
                records.slice(-15).reverse().map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {new Date(r.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200 capitalize">
                      {r.provider_id}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300">
                      {r.model_id}
                    </td>
                    <td className="py-3 px-4 font-mono text-blue-500">{(r.input_tokens || 0).toLocaleString()}</td>
                    <td className="py-3 px-4 font-mono text-emerald-500">{(r.output_tokens || 0).toLocaleString()}</td>
                    <td className="py-3 px-4 font-mono text-purple-500">{(r.cached_input_tokens || 0).toLocaleString()}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                      {(r.total_tokens || 0).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-amber-500">
                      ${(r.calculated_cost || 0).toFixed(5)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          r.authenticity === 'ACTUAL'
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                            : r.authenticity === 'IMPORTED'
                            ? 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'
                            : 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
                        }`}
                      >
                        {r.authenticity}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
