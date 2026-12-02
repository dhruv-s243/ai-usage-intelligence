import React, { useState, useEffect } from 'react';
import {
  History,
  Clock,
  Coins,
  DollarSign,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  FileCode2,
  ExternalLink
} from 'lucide-react';
import { sessionsAPI, providersAPI, projectsAPI } from '../services/api';
import { Modal } from '../components/common/Modal';

export const SessionHistory = () => {
  const [sessions, setSessions] = useState([]);
  const [providers, setProviders] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedSessionDetail, setSelectedSessionDetail] = useState(null);

  const [newSession, setNewSession] = useState({
    title: '',
    provider_id: 'anthropic',
    model_id: 'claude-3-5-sonnet',
    project_id: '',
    duration_seconds: 900,
    input_tokens: 3500,
    output_tokens: 850,
    cached_tokens: 1200,
    notes: 'Interactive coding task'
  });

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const [sessRes, provRes, projRes] = await Promise.all([
        sessionsAPI.list({ limit: 100 }),
        providersAPI.list(),
        projectsAPI.list()
      ]);
      setSessions(sessRes.data);
      setProviders(provRes.data);
      setProjects(projRes.data);
      if (projRes.data.length > 0) {
        setNewSession((prev) => ({ ...prev, project_id: projRes.data[0].id }));
      }
    } catch (err) {
      console.error('Failed to load session history:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSession = async (e) => {
    e.preventDefault();
    try {
      await sessionsAPI.create(newSession);
      setShowAddModal(false);
      loadSessions();
    } catch (err) {
      alert('Failed to log session: ' + (err.response?.data?.detail || err.message));
    }
  };

  const viewSessionDetail = async (sessionId) => {
    try {
      const res = await sessionsAPI.getDetail(sessionId);
      setSelectedSessionDetail(res.data);
    } catch (err) {
      alert('Failed to load session details');
    }
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '0s';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const filteredSessions = sessions.filter(
    (s) =>
      s.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.provider_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.model_id?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">AI Session Monitoring</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track individual agentic, pair-programming, and conversational sessions with duration and token consumption.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-blue-500/20 transition"
        >
          <Plus className="w-4 h-4" /> Log Manual Session
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="flex items-center gap-3 bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-xl px-4 py-2.5">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="Search sessions by title, provider, or model..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full text-xs bg-transparent outline-none text-slate-800 dark:text-slate-200"
        />
      </div>

      {/* Sessions Table */}
      <div className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-6 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4 rounded-l-xl">Session Title</th>
                <th className="py-3 px-4">Provider & Model</th>
                <th className="py-3 px-4">Project</th>
                <th className="py-3 px-4">Start Time</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Tokens (In / Out / Cached)</th>
                <th className="py-3 px-4">Est. Cost</th>
                <th className="py-3 px-4">Data Source</th>
                <th className="py-3 px-4 rounded-r-xl">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-darkBorder">
              {filteredSessions.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                  <td className="py-3 px-4 font-bold text-slate-900 dark:text-white max-w-xs truncate">
                    {s.title}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-800 dark:text-slate-200">{s.provider_name}</div>
                    <div className="font-mono text-[11px] text-slate-400">{s.model_id}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {s.project_name || 'Unassigned'}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-500">
                    {new Date(s.start_time).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300">
                    {formatDuration(s.duration_seconds)}
                  </td>
                  <td className="py-3 px-4 font-mono">
                    <span className="text-blue-500">{s.input_tokens.toLocaleString()}</span> /{' '}
                    <span className="text-emerald-500">{s.output_tokens.toLocaleString()}</span> /{' '}
                    <span className="text-purple-500">{(s.cached_tokens || 0).toLocaleString()}</span>
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                    ${s.estimated_cost?.toFixed(4) || '0.0000'}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400">
                      {s.data_source}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => viewSessionDetail(s.id)}
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log Manual Session Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Log AI Work Session"
      >
        <form onSubmit={handleCreateSession} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Session Title
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Refactoring MongoDB indexing & pipeline"
              value={newSession.title}
              onChange={(e) => setNewSession({ ...newSession, title: e.target.value })}
              className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                AI Provider
              </label>
              <select
                value={newSession.provider_id}
                onChange={(e) => setNewSession({ ...newSession, provider_id: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Associated Project
              </label>
              <select
                value={newSession.project_id}
                onChange={(e) => setNewSession({ ...newSession, project_id: e.target.value })}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
              >
                {projects.map((pr) => (
                  <option key={pr.id} value={pr.id}>{pr.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Input Tokens</label>
              <input
                type="number"
                value={newSession.input_tokens}
                onChange={(e) => setNewSession({ ...newSession, input_tokens: Number(e.target.value) })}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Output Tokens</label>
              <input
                type="number"
                value={newSession.output_tokens}
                onChange={(e) => setNewSession({ ...newSession, output_tokens: Number(e.target.value) })}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Duration (Sec)</label>
              <input
                type="number"
                value={newSession.duration_seconds}
                onChange={(e) => setNewSession({ ...newSession, duration_seconds: Number(e.target.value) })}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
            >
              Save Session
            </button>
          </div>
        </form>
      </Modal>

      {/* Inspect Session Modal */}
      {selectedSessionDetail && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedSessionDetail(null)}
          title={`Session Details: ${selectedSessionDetail.session.title}`}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-xs">
              <div>
                <span className="text-slate-400">Total Tokens:</span>
                <span className="font-bold ml-2 text-slate-900 dark:text-white">
                  {selectedSessionDetail.session.total_tokens.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-slate-400">Est. Cost:</span>
                <span className="font-bold ml-2 text-emerald-500">
                  ${selectedSessionDetail.session.estimated_cost?.toFixed(4)}
                </span>
              </div>
              <div>
                <span className="text-slate-400">Duration:</span>
                <span className="font-mono ml-2">
                  {formatDuration(selectedSessionDetail.session.duration_seconds)}
                </span>
              </div>
              <div>
                <span className="text-slate-400">Source:</span>
                <span className="font-mono ml-2">
                  {selectedSessionDetail.session.data_source}
                </span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                Attached Atomic Records ({selectedSessionDetail.records.length})
              </h4>
              {selectedSessionDetail.records.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No sub-records attached to this session.</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {selectedSessionDetail.records.map((r) => (
                    <div key={r.id} className="text-xs p-2 bg-slate-50 dark:bg-slate-800 rounded-lg flex justify-between">
                      <span className="font-mono">{new Date(r.timestamp).toLocaleTimeString()}</span>
                      <span>{r.input_tokens} in / {r.output_tokens} out</span>
                      <span className="font-bold">${r.calculated_cost.toFixed(4)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedSessionDetail(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
