import React, { useState, useEffect } from 'react';
import {
  FolderGit2,
  Plus,
  Coins,
  DollarSign,
  Layers,
  ArrowUpRight,
  Sparkles,
  BarChart2
} from 'lucide-react';
import { projectsAPI } from '../services/api';
import { Modal } from '../components/common/Modal';

export const ProjectTracking = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newProject, setNewProject] = useState({
    name: '',
    description: '',
    color: '#3B82F6',
    monthly_budget_usd: 100.0,
    monthly_token_cap: 25000000
  });

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const res = await projectsAPI.list();
      setProjects(res.data);
    } catch (err) {
      console.error('Failed to load projects:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    try {
      await projectsAPI.create(newProject);
      setShowAddModal(false);
      setNewProject({
        name: '',
        description: '',
        color: '#3B82F6',
        monthly_budget_usd: 100.0,
        monthly_token_cap: 25000000
      });
      loadProjects();
    } catch (err) {
      alert('Failed to create project: ' + (err.response?.data?.detail || err.message));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Project-Wise AI Tracking</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Associate AI usage with defense inspection systems, vision pipelines, automation scripts, and custom tasks.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-blue-500/20 transition"
        >
          <Plus className="w-4 h-4" /> Create New Project
        </button>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {projects.map((proj) => {
          const budget = proj.monthly_budget_usd || 1.0;
          const pct = Math.min((proj.total_cost / budget) * 100, 100);

          return (
            <div
              key={proj.id}
              className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition duration-200"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: proj.color || '#3B82F6' }}
                    ></span>
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">{proj.name}</h3>
                  </div>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {proj.total_sessions} Sessions
                  </span>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 mb-6">
                  {proj.description || 'No description provided.'}
                </p>

                {/* Metrics */}
                <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl mb-4">
                  <div>
                    <span className="text-[11px] text-slate-400">Total Tokens</span>
                    <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                      {proj.total_tokens.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400">Estimated Cost</span>
                    <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                      ${proj.total_cost.toFixed(4)}
                    </div>
                  </div>
                </div>

                {/* Budget Progress Bar */}
                <div className="space-y-1.5 mb-4">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-500 dark:text-slate-400">Monthly Budget Cap</span>
                    <span className="text-slate-800 dark:text-slate-200">
                      ${proj.total_cost.toFixed(2)} / ${budget.toFixed(2)} ({pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        pct > 90 ? 'bg-red-500' : pct > 75 ? 'bg-amber-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                </div>

                {/* Used Tools & Models */}
                <div className="space-y-2">
                  <div className="text-[11px] text-slate-400 font-medium">Associated AI Models:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {proj.used_models?.length > 0 ? (
                      proj.used_models.map((m, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-lg text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        >
                          {m}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400 italic">No usage recorded yet</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Project Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Create New Tracked Project"
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Project Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. DOD Inspection System, CementVision"
              value={newProject.name}
              onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
              className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              placeholder="Project purpose and scope..."
              value={newProject.description}
              onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
              className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Monthly Budget (USD)
              </label>
              <input
                type="number"
                step="0.01"
                value={newProject.monthly_budget_usd}
                onChange={(e) => setNewProject({ ...newProject, monthly_budget_usd: Number(e.target.value) })}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Color Tag
              </label>
              <input
                type="color"
                value={newProject.color}
                onChange={(e) => setNewProject({ ...newProject, color: e.target.value })}
                className="w-full h-9 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-pointer"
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
              Save Project
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
