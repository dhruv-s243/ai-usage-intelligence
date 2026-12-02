import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Download,
  Calendar,
  FileText,
  FileCheck2,
  Table,
  Sparkles
} from 'lucide-react';
import { reportsAPI } from '../services/api';

export const Reports = () => {
  const [reportPeriod, setReportPeriod] = useState({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1
  });
  const [monthlyData, setMonthlyData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exportDays, setExportDays] = useState(30);

  useEffect(() => {
    loadMonthlyReport();
  }, [reportPeriod]);

  const loadMonthlyReport = async () => {
    setLoading(true);
    try {
      const res = await reportsAPI.getMonthly(reportPeriod.year, reportPeriod.month);
      setMonthlyData(res.data);
    } catch (err) {
      console.error('Failed to load monthly report:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = (format) => {
    const url = reportsAPI.getExportUrl(format, exportDays);
    window.open(url, '_blank');
  };

  const summary = monthlyData?.summary;
  const providers = monthlyData?.providers_breakdown || [];
  const projects = monthlyData?.projects_breakdown || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Reports & Multi-Format Export</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Generate executive summaries, daily breakdowns, and export professional CSV, Excel (.xlsx), and PDF reports.
          </p>
        </div>

        {/* Export Buttons Strip */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleDownload('csv')}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-sm transition"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            onClick={() => handleDownload('excel')}
            className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-sm transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Export Excel
          </button>
          <button
            onClick={() => handleDownload('pdf')}
            className="flex items-center gap-1.5 px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow-sm transition"
          >
            <FileText className="w-3.5 h-3.5" /> Export PDF
          </button>
        </div>
      </div>

      {/* Period Selection */}
      <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-4 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
          <Calendar className="w-4 h-4 text-blue-500" />
          <span>Report Period:</span>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={reportPeriod.month}
            onChange={(e) => setReportPeriod({ ...reportPeriod, month: Number(e.target.value) })}
            className="text-xs px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
          >
            {[...Array(12)].map((_, i) => (
              <option key={i + 1} value={i + 1}>
                {new Date(0, i).toLocaleString('en', { month: 'long' })}
              </option>
            ))}
          </select>
          <select
            value={reportPeriod.year}
            onChange={(e) => setReportPeriod({ ...reportPeriod, year: Number(e.target.value) })}
            className="text-xs px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
          >
            {[2024, 2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Executive Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-5">
          <span className="text-xs text-slate-500 dark:text-slate-400">Total Consumption</span>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {summary?.total_tokens ? summary.total_tokens.toLocaleString() : '0'}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Tokens in selected period</div>
        </div>
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-5">
          <span className="text-xs text-slate-500 dark:text-slate-400">Estimated Cost</span>
          <div className="text-2xl font-bold text-emerald-500 mt-1">
            ${summary?.total_estimated_spending ? summary.total_estimated_spending.toFixed(4) : '0.0000'}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Calculated expenditure</div>
        </div>
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-5">
          <span className="text-xs text-slate-500 dark:text-slate-400">AI Sessions</span>
          <div className="text-2xl font-bold text-blue-500 mt-1">
            {summary?.total_ai_sessions || 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Completed sessions</div>
        </div>
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-5">
          <span className="text-xs text-slate-500 dark:text-slate-400">Top Performing Assistant</span>
          <div className="text-2xl font-bold text-purple-500 mt-1 truncate">
            {summary?.most_used_assistant || 'N/A'}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Most active tool</div>
        </div>
      </div>

      {/* Breakdown Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Provider Breakdown */}
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-6 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            Provider Breakdown
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-2.5 px-3 rounded-l-lg">Provider</th>
                  <th className="py-2.5 px-3">Tokens</th>
                  <th className="py-2.5 px-3">Cost (USD)</th>
                  <th className="py-2.5 px-3 rounded-r-lg">Requests</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-darkBorder">
                {providers.map((p, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-200 capitalize">
                      {p.name}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-blue-500">{p.total_tokens.toLocaleString()}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-emerald-500">${p.calculated_cost.toFixed(4)}</td>
                    <td className="py-2.5 px-3 font-mono">{p.request_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Project Breakdown */}
        <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-6 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            Project Allocation
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-2.5 px-3 rounded-l-lg">Project</th>
                  <th className="py-2.5 px-3">Tokens</th>
                  <th className="py-2.5 px-3">Cost (USD)</th>
                  <th className="py-2.5 px-3 rounded-r-lg">Requests</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-darkBorder">
                {projects.map((pr, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-200">
                      {pr.name}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-blue-500">{pr.total_tokens.toLocaleString()}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-emerald-500">${pr.calculated_cost.toFixed(4)}</td>
                    <td className="py-2.5 px-3 font-mono">{pr.request_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
