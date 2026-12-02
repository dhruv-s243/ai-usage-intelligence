import React, { useState, useEffect } from 'react';
import {
  FileUp,
  FolderSearch,
  PlusCircle,
  Calculator,
  Download,
  CheckCircle,
  AlertCircle,
  FileText,
  Sparkles,
  Layers
} from 'lucide-react';
import { Modal } from './Modal';
import { importAPI, providersAPI, projectsAPI, costAPI } from '../../services/api';

export const QuickActionsModal = ({ isOpen, onClose, onRefreshData, setActivePage }) => {
  const [tab, setTab] = useState('import'); // 'import', 'scan', 'manual'
  const [providers, setProviders] = useState([]);
  const [projects, setProjects] = useState([]);

  // Import State
  const [importProvider, setImportProvider] = useState('anthropic');
  const [importProject, setImportProject] = useState('');
  const [importType, setImportType] = useState('csv');
  const [fileToUpload, setFileToUpload] = useState(null);
  const [importStatus, setImportStatus] = useState(null);

  // Log Scan State
  const [scanProvider, setScanProvider] = useState('antigravity');
  const [scanPath, setScanPath] = useState('C:\\Users\\Dhruv\\.gemini\\antigravity\\brain');
  const [scanStatus, setScanStatus] = useState(null);

  // Manual Usage State
  const [manualRecord, setManualRecord] = useState({
    provider_id: 'anthropic',
    model_id: 'claude-3-5-sonnet',
    project_id: '',
    input_tokens: 4500,
    output_tokens: 1200,
    cached_input_tokens: 1500,
    notes: 'Feature development session'
  });
  const [manualCostPreview, setManualCostPreview] = useState(0.0);
  const [manualStatus, setManualStatus] = useState(null);

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  useEffect(() => {
    calculateManualCost();
  }, [manualRecord.model_id, manualRecord.input_tokens, manualRecord.output_tokens, manualRecord.cached_input_tokens]);

  const loadData = async () => {
    try {
      const [provRes, projRes] = await Promise.all([
        providersAPI.list(),
        projectsAPI.list()
      ]);
      setProviders(provRes.data);
      setProjects(projRes.data);
      if (projRes.data.length > 0) {
        setImportProject(projRes.data[0].id);
        setManualRecord(prev => ({ ...prev, project_id: projRes.data[0].id }));
      }
    } catch (err) {
      console.warn('Failed to load modal dependencies:', err);
    }
  };

  const calculateManualCost = async () => {
    try {
      const res = await costAPI.estimate({
        model_id: manualRecord.model_id,
        input_tokens: manualRecord.input_tokens,
        output_tokens: manualRecord.output_tokens,
        cached_input_tokens: manualRecord.cached_input_tokens
      });
      setManualCostPreview(res.data.estimated_cost_usd);
    } catch (e) {
      // Ignore
    }
  };

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!fileToUpload) return;

    const formData = new FormData();
    formData.append('file', fileToUpload);
    formData.append('provider_id', importProvider);
    if (importProject) formData.append('project_id', importProject);

    setImportStatus({ loading: true, message: 'Parsing and ingesting records...' });
    try {
      const res = importType === 'csv'
        ? await importAPI.importCSV(formData)
        : await importAPI.importJSON(formData);

      setImportStatus({
        success: true,
        message: `Success! Ingested ${res.data.records_inserted} records (${res.data.duplicates_skipped} duplicates safely skipped).`
      });
      if (onRefreshData) onRefreshData();
      setTimeout(() => {
        onClose();
        setImportStatus(null);
        setFileToUpload(null);
      }, 1500);
    } catch (err) {
      setImportStatus({
        error: true,
        message: err.response?.data?.detail || 'Import failed. Check format.'
      });
    }
  };

  const handleScanLogs = async (e) => {
    e.preventDefault();
    setScanStatus({ loading: true, message: 'Scanning directory for documented transcript.jsonl logs...' });

    const formData = new FormData();
    formData.append('provider_id', scanProvider);
    formData.append('path', scanPath);
    if (importProject) formData.append('project_id', importProject);

    try {
      const res = await importAPI.scanLogs(formData);
      setScanStatus({
        success: true,
        message: `Completed! Parsed ${res.data.rows_parsed} turns, inserted ${res.data.records_inserted} new atomic records.`
      });
      if (onRefreshData) onRefreshData();
      setTimeout(() => {
        onClose();
        setScanStatus(null);
      }, 1800);
    } catch (err) {
      setScanStatus({
        error: true,
        message: err.response?.data?.detail || 'Scan failed. Check path accessibility.'
      });
    }
  };

  const handleCreateManual = async (e) => {
    e.preventDefault();
    setManualStatus({ loading: true, message: 'Saving usage record...' });
    try {
      await importAPI.manualUsage({
        ...manualRecord,
        timestamp: new Date().toISOString()
      });
      setManualStatus({
        success: true,
        message: `Saved! Estimated Cost: $${manualCostPreview.toFixed(5)}`
      });
      if (onRefreshData) onRefreshData();
      setTimeout(() => {
        onClose();
        setManualStatus(null);
      }, 1200);
    } catch (err) {
      setManualStatus({
        error: true,
        message: err.response?.data?.detail || 'Failed to save record.'
      });
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="AI Intelligence Operations & Quick Actions">
      <div className="space-y-4">
        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-700/80">
          <button
            onClick={() => setTab('import')}
            className={`flex items-center gap-2 pb-3 px-3 text-xs font-semibold border-b-2 transition ${
              tab === 'import'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <FileUp className="w-4 h-4" />
            Import CSV / JSON
          </button>
          <button
            onClick={() => setTab('scan')}
            className={`flex items-center gap-2 pb-3 px-3 text-xs font-semibold border-b-2 transition ${
              tab === 'scan'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <FolderSearch className="w-4 h-4" />
            Scan Antigravity Logs
          </button>
          <button
            onClick={() => setTab('manual')}
            className={`flex items-center gap-2 pb-3 px-3 text-xs font-semibold border-b-2 transition ${
              tab === 'manual'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            Log Manual Usage
          </button>
        </div>

        {/* Tab 1: File Importer */}
        {tab === 'import' && (
          <form onSubmit={handleFileUpload} className="space-y-3.5">
            <div className="p-3 rounded-xl bg-blue-50/60 dark:bg-blue-900/15 border border-blue-200/60 dark:border-blue-800/40 text-xs text-slate-600 dark:text-slate-300">
              Ingest official export reports from <strong>Anthropic Console CSV</strong>, <strong>OpenAI Usage JSON</strong>, <strong>Google AI Studio JSON</strong>, <strong>ChatGPT conversations.json</strong>, or <strong>Cursor exports</strong>.
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  AI Provider
                </label>
                <select
                  value={importProvider}
                  onChange={(e) => setImportProvider(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                >
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tag Project (Optional)
                </label>
                <select
                  value={importProject}
                  onChange={(e) => setImportProject(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                >
                  <option value="">Unassigned</option>
                  {projects.map((pr) => (
                    <option key={pr.id} value={pr.id}>{pr.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-4 py-1">
              <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                <input
                  type="radio"
                  name="importTypeModal"
                  checked={importType === 'csv'}
                  onChange={() => setImportType('csv')}
                  className="text-blue-600"
                />
                CSV Format
              </label>
              <label className="flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                <input
                  type="radio"
                  name="importTypeModal"
                  checked={importType === 'json'}
                  onChange={() => setImportType('json')}
                  className="text-blue-600"
                />
                JSON Format
              </label>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Upload File
              </label>
              <input
                type="file"
                required
                accept={importType === 'csv' ? '.csv' : '.json,.jsonl'}
                onChange={(e) => setFileToUpload(e.target.files[0])}
                className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-slate-800 dark:file:text-slate-200"
              />
            </div>

            {importStatus && (
              <div
                className={`p-3 rounded-xl text-xs font-medium ${
                  importStatus.error
                    ? 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400'
                    : importStatus.success
                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400'
                    : 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400'
                }`}
              >
                {importStatus.message}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!fileToUpload || importStatus?.loading}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 shadow-md shadow-blue-500/20"
              >
                Import & Ingest
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: Antigravity Log Scanner */}
        {tab === 'scan' && (
          <form onSubmit={handleScanLogs} className="space-y-3.5">
            <div className="p-3 rounded-xl bg-purple-50/60 dark:bg-purple-900/15 border border-purple-200/60 dark:border-purple-800/40 text-xs text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-purple-700 dark:text-purple-300">Sanctioned Local Telemetry:</span> Automatically scans documented Antigravity <code>transcript.jsonl</code> logs and Claude Code CLI transcripts directly on your filesystem. Zero private database probing.
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Assistant Environment
              </label>
              <select
                value={scanProvider}
                onChange={(e) => setScanProvider(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
              >
                <option value="antigravity">Google Antigravity (Agentic Brain Directory)</option>
                <option value="anthropic">Anthropic Claude Code CLI (~/.claude/)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Log Directory or File Path
              </label>
              <input
                type="text"
                required
                value={scanPath}
                onChange={(e) => setScanPath(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none font-mono"
              />
            </div>

            {scanStatus && (
              <div
                className={`p-3 rounded-xl text-xs font-medium ${
                  scanStatus.error
                    ? 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400'
                    : scanStatus.success
                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400'
                    : 'bg-purple-50 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400'
                }`}
              >
                {scanStatus.message}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={scanStatus?.loading}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-purple-600 hover:bg-purple-700 text-white disabled:opacity-50 shadow-md shadow-purple-500/20"
              >
                Start Telemetry Scan
              </button>
            </div>
          </form>
        )}

        {/* Tab 3: Manual Usage Record */}
        {tab === 'manual' && (
          <form onSubmit={handleCreateManual} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  AI Provider
                </label>
                <select
                  value={manualRecord.provider_id}
                  onChange={(e) => setManualRecord({ ...manualRecord, provider_id: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none"
                >
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Model Identifier
                </label>
                <input
                  type="text"
                  required
                  value={manualRecord.model_id}
                  onChange={(e) => setManualRecord({ ...manualRecord, model_id: e.target.value })}
                  className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Input Tokens</label>
                <input
                  type="number"
                  value={manualRecord.input_tokens}
                  onChange={(e) => setManualRecord({ ...manualRecord, input_tokens: Number(e.target.value) })}
                  className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Output Tokens</label>
                <input
                  type="number"
                  value={manualRecord.output_tokens}
                  onChange={(e) => setManualRecord({ ...manualRecord, output_tokens: Number(e.target.value) })}
                  className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Cached Tokens</label>
                <input
                  type="number"
                  value={manualRecord.cached_input_tokens}
                  onChange={(e) => setManualRecord({ ...manualRecord, cached_input_tokens: Number(e.target.value) })}
                  className="w-full text-xs px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 outline-none font-mono"
                />
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl flex items-center justify-between">
              <span className="text-xs text-slate-500">Live Dynamic Cost:</span>
              <span className="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                ${manualCostPreview.toFixed(6)}
              </span>
            </div>

            {manualStatus && (
              <div
                className={`p-3 rounded-xl text-xs font-medium ${
                  manualStatus.error
                    ? 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400'
                    : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400'
                }`}
              >
                {manualStatus.message}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={manualStatus?.loading}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 shadow-md shadow-emerald-500/20"
              >
                Save Usage Record
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};
