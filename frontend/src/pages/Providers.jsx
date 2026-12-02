import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Key,
  CheckCircle,
  AlertTriangle,
  FileUp,
  FolderOpen,
  Plus,
  RefreshCw,
  ExternalLink,
  ShieldAlert
} from 'lucide-react';
import { providersAPI, importAPI } from '../services/api';
import { Modal } from '../components/common/Modal';

export const Providers = () => {
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importType, setImportType] = useState('csv');
  const [fileToUpload, setFileToUpload] = useState(null);
  const [importStatus, setImportStatus] = useState(null);

  useEffect(() => {
    loadProviders();
  }, []);

  const loadProviders = async () => {
    setLoading(true);
    try {
      const res = await providersAPI.list();
      setProviders(res.data);
    } catch (err) {
      console.error('Failed to load providers:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveKey = async () => {
    if (!selectedProvider) return;
    try {
      await providersAPI.update(selectedProvider.id, {
        api_key: apiKeyInput,
      });
      setShowKeyModal(false);
      setApiKeyInput('');
      loadProviders();
    } catch (err) {
      alert('Failed to save API credentials');
    }
  };

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!fileToUpload || !selectedProvider) return;

    const formData = new FormData();
    formData.append('file', fileToUpload);
    formData.append('provider_id', selectedProvider.id);

    try {
      setImportStatus({ loading: true, message: 'Processing import...' });
      const res = importType === 'csv'
        ? await importAPI.importCSV(formData)
        : await importAPI.importJSON(formData);

      setImportStatus({
        success: true,
        message: `Imported ${res.data.records_inserted} records! (${res.data.duplicates_skipped} duplicates skipped)`
      });
      loadProviders();
      setTimeout(() => {
        setShowImportModal(false);
        setImportStatus(null);
        setFileToUpload(null);
      }, 2000);
    } catch (err) {
      setImportStatus({
        error: true,
        message: err.response?.data?.detail || 'Import failed. Check format.'
      });
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'CONNECTED':
        return (
          <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <CheckCircle className="w-3.5 h-3.5" /> Connected
          </span>
        );
      case 'PARTIALLY_SUPPORTED':
        return (
          <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
            <AlertTriangle className="w-3.5 h-3.5" /> Partially Supported
          </span>
        );
      case 'AVAILABLE':
        return (
          <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
            Available
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">AI Tool & Provider Integrations</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Manage official API connections, CSV/JSON report importers, and documented local log parsers.
          </p>
        </div>
        <button
          onClick={loadProviders}
          className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
        >
          <RefreshCw className="w-4 h-4" /> Refresh Status
        </button>
      </div>

      {/* Security Notice */}
      <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/40 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-600 dark:text-slate-300">
          <span className="font-semibold text-slate-900 dark:text-white">Zero Fabrication & Secure Storage:</span> All API credentials are encrypted with AES-256/Fernet before storage in MongoDB. Token metrics are never fabricated; tools without direct API access are designated as Partially Supported or Log Parser.
        </div>
      </div>

      {/* Providers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {providers.map((p) => (
          <div
            key={p.id}
            className="bg-white dark:bg-darkCard border border-slate-200 dark:border-darkBorder rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:border-blue-500/50 transition duration-200"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center font-bold text-blue-600 dark:text-blue-400">
                    {p.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">{p.name}</h3>
                    <span className="text-[11px] text-slate-400 uppercase tracking-wider">{p.provider_type}</span>
                  </div>
                </div>
                {getStatusBadge(p.status)}
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-4">
                {p.description}
              </p>

              {/* Metrics Pills */}
              <div className="grid grid-cols-3 gap-2 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl mb-4 text-center">
                <div>
                  <div className="text-[10px] text-slate-400">Records</div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{p.total_records}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Tokens</div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{p.total_tokens.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Cost</div>
                  <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">${p.total_cost.toFixed(2)}</div>
                </div>
              </div>

              {p.has_credentials && (
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 mb-4 bg-emerald-500/10 px-2.5 py-1 rounded-lg">
                  <Key className="w-3 h-3" />
                  <span>Key Configured: {p.masked_key}</span>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-darkBorder">
              {p.supports_api && (
                <button
                  onClick={() => {
                    setSelectedProvider(p);
                    setShowKeyModal(true);
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-semibold transition"
                >
                  <Key className="w-3.5 h-3.5" />
                  {p.has_credentials ? 'Update Key' : 'Connect API'}
                </button>
              )}

              {p.supports_export_import && (
                <button
                  onClick={() => {
                    setSelectedProvider(p);
                    setShowImportModal(true);
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-blue-50 hover:bg-blue-100 dark:bg-blue-600/20 dark:hover:bg-blue-600/30 text-blue-600 dark:text-blue-400 rounded-xl text-xs font-semibold transition"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  Import
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* API Key Modal */}
      <Modal
        isOpen={showKeyModal}
        onClose={() => setShowKeyModal(false)}
        title={`Configure ${selectedProvider?.name} API Key`}
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Enter your official API key for {selectedProvider?.name}. Credentials are automatically encrypted using Fernet (AES-128-CBC with SHA256 HMAC).
          </p>
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              API Secret Key
            </label>
            <input
              type="password"
              placeholder="sk-..."
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setShowKeyModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveKey}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white"
            >
              Save Credentials
            </button>
          </div>
        </div>
      </Modal>

      {/* File Import Modal */}
      <Modal
        isOpen={showImportModal}
        onClose={() => {
          setShowImportModal(false);
          setImportStatus(null);
        }}
        title={`Import Usage Data for ${selectedProvider?.name}`}
      >
        <form onSubmit={handleFileUpload} className="space-y-4">
          <div className="flex items-center gap-4 border-b border-slate-100 dark:border-slate-800 pb-3">
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="radio"
                name="importType"
                checked={importType === 'csv'}
                onChange={() => setImportType('csv')}
                className="text-blue-600"
              />
              CSV Export
            </label>
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="radio"
                name="importType"
                checked={importType === 'json'}
                onChange={() => setImportType('json')}
                className="text-blue-600"
              />
              JSON Export / Conversations
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Select Usage Report File
            </label>
            <input
              type="file"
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
              onClick={() => setShowImportModal(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={!fileToUpload || importStatus?.loading}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
            >
              Upload & Parse
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
