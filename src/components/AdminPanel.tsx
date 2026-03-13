import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Download, Upload, Trash2, RefreshCw, FileText, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import Papa from 'papaparse';

interface Registration {
  _id: string;
  type: 'email' | 'phone';
  value: string;
  createdAt: string;
}

export default function AdminPanel({ onClose }: { onClose: () => void }) {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [importing, setImporting] = useState(false);

  const fetchRegistrations = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/registrations');
      if (!response.ok) throw new Error('Failed to fetch data');
      const data = await response.json();
      setRegistrations(data);
    } catch (err) {
      setError('Could not load registrations');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistrations();
  }, []);

  const handleDownload = () => {
    const csv = Papa.unparse(registrations.map(r => ({
      ID: r._id,
      Type: r.type,
      Value: r.value,
      Date: new Date(r.createdAt).toLocaleString()
    })));
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `registrations_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setError('');
    setSuccess('');

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          // Map CSV headers to our schema (case-insensitive)
          const mappedData = results.data.map((row: any) => {
            const type = (row.Type || row.type || '').toLowerCase();
            const value = row.Value || row.value;
            return { type, value };
          }).filter(item => (item.type === 'email' || item.type === 'phone') && item.value);

          if (mappedData.length === 0) {
            throw new Error('No valid data found in CSV. Ensure columns are "Type" and "Value".');
          }

          const response = await fetch('/api/admin/registrations/bulk', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ data: mappedData }),
          });

          if (!response.ok) throw new Error('Import failed');
          
          const result = await response.json();
          setSuccess(result.message);
          fetchRegistrations();
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Failed to import data');
        } finally {
          setImporting(false);
          // Reset input
          e.target.value = '';
        }
      }
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this record?')) return;
    
    try {
      const response = await fetch(`/api/admin/registrations/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Delete failed');
      setRegistrations(prev => prev.filter(r => r._id !== id));
      setSuccess('Record deleted');
    } catch (err) {
      setError('Failed to delete record');
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 font-sans"
    >
      <motion.div 
        initial={{ scale: 0.95, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        className="bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="p-6 border-bottom border-gray-100 flex items-center justify-between bg-gray-50">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Admin Dashboard</h2>
            <p className="text-sm text-gray-500">Manage user registrations and data</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-gray-200 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Toolbar */}
        <div className="p-4 border-bottom border-gray-100 flex flex-wrap gap-3 items-center justify-between bg-white">
          <div className="flex gap-2">
            <button 
              onClick={handleDownload}
              disabled={registrations.length === 0}
              className="flex items-center gap-2 px-4 py-2 bg-black text-white rounded-xl text-sm font-medium hover:bg-gray-800 transition-all disabled:opacity-50"
            >
              <Download size={16} />
              Download CSV
            </button>
            <label className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-200 cursor-pointer transition-all">
              <Upload size={16} />
              {importing ? 'Importing...' : 'Upload CSV'}
              <input 
                type="file" 
                accept=".csv" 
                className="hidden" 
                onChange={handleFileUpload}
                disabled={importing}
              />
            </label>
          </div>
          <button 
            onClick={fetchRegistrations}
            className="p-2 text-gray-500 hover:text-black transition-colors"
            title="Refresh"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        {/* Status Messages */}
        {(error || success) && (
          <div className="px-6 py-3">
            {error && (
              <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-xl text-sm">
                <AlertCircle size={16} />
                {error}
              </div>
            )}
            {success && (
              <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 p-3 rounded-xl text-sm">
                <CheckCircle2 size={16} />
                {success}
              </div>
            )}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          {loading && registrations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400">
              <RefreshCw size={32} className="animate-spin mb-4" />
              <p>Loading data...</p>
            </div>
          ) : registrations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-gray-400 border-2 border-dashed border-gray-100 rounded-3xl">
              <FileText size={48} className="mb-4 opacity-20" />
              <p>No registrations found yet</p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-gray-100 shadow-sm">
              <table className="w-full text-left border-collapse table-fixed">
                <thead>
                  <tr className="bg-gray-50/50 text-gray-400 text-[10px] uppercase tracking-widest border-b border-gray-100">
                    <th className="px-6 py-4 font-bold w-24">Type</th>
                    <th className="px-6 py-4 font-bold">Value</th>
                    <th className="px-6 py-4 font-bold w-32">Date</th>
                    <th className="px-6 py-4 font-bold w-20 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {registrations.map((reg) => (
                    <tr 
                      key={reg._id} 
                      className="group hover:bg-gray-50/80 transition-all duration-200 ease-in-out"
                    >
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[9px] font-bold tracking-wider uppercase ${
                          reg.type === 'email' 
                            ? 'bg-blue-50 text-blue-600 border border-blue-100' 
                            : 'bg-purple-50 text-purple-600 border border-purple-100'
                        }`}>
                          {reg.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700 font-medium truncate" title={reg.value}>
                        {reg.value}
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-400 font-mono">
                        {new Date(reg.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={() => handleDelete(reg._id)}
                          className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                          title="Delete record"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 text-center text-[10px] text-gray-400 uppercase tracking-widest">
          Total Registrations: {registrations.length}
        </div>
      </motion.div>
    </motion.div>
  );
}
