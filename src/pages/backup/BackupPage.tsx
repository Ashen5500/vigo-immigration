import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { supabase } from '../../lib/supabase';
import { Backup } from '../../lib/types';
import { Database, Download, RefreshCw, CheckCircle, AlertCircle, Clock } from 'lucide-react';

export default function BackupPage() {
  const { user } = useAuth();
  const [backups, setBackups] = useState<Backup[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    const { data } = await supabase.from('backups').select('*').order('created_at', { ascending: false });
    setBackups(data ?? []);
    setLoading(false);
  }

  async function createBackup() {
    setCreating(true);
    await supabase.rpc('pg_catalog.pg_tables' as any);

    const tables_to_backup = ['clients', 'personal_details', 'passport_details', 'company_details', 'work_details', 'remarks', 'documents', 'invoices', 'invoice_items', 'email_logs'];
    const backupData: Record<string, any[]> = {};

    for (const table of tables_to_backup) {
      const { data } = await (supabase.from(table as any) as any).select('*');
      backupData[table] = data ?? [];
    }

    const json = JSON.stringify(backupData, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const fileName = `vigo-backup-${new Date().toISOString().split('T')[0]}.json`;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);

    const { data: backup } = await supabase.from('backups').insert({
      type: 'manual',
      file_name: fileName,
      status: 'completed',
      triggered_by: user?.id,
    }).select().single();

    if (backup) setBackups(prev => [backup, ...prev]);
    setCreating(false);
  }

  const statusIcon = (s: string) => {
    if (s === 'completed') return <CheckCircle className="w-4 h-4 text-emerald-500" />;
    if (s === 'failed') return <AlertCircle className="w-4 h-4 text-rose-500" />;
    return <Clock className="w-4 h-4 text-amber-500" />;
  };

  return (
    <div className="p-5 sm:p-7 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-slate-900">Backup & Data</h1>
        <p className="text-slate-500 text-sm mt-0.5">Download a full JSON export of all Vigo Immigration client data</p>
      </div>

      {/* Info card */}
      <div className="rounded-2xl bg-gradient-to-r from-[#071B36] to-[#0E2E5C] text-white p-5 mb-6 flex gap-4 shadow-elevated">
        <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center flex-shrink-0">
          <Database className="w-5 h-5 text-[#F6C23E]" />
        </div>
        <div>
          <h3 className="font-display font-semibold text-white mb-1">About System Backups</h3>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Backups export all client records, invoices, remarks, and email logs as a structured JSON file downloaded directly to your computer. Keep archives in a secure encrypted location.
          </p>
        </div>
      </div>

      {/* Create backup */}
      <div className="vigo-card p-5 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-semibold text-slate-900">Manual Export</h2>
            <p className="text-sm text-slate-500 mt-0.5">Download a complete snapshot of your database tables</p>
          </div>
          <button
            onClick={createBackup}
            disabled={creating}
            className="vigo-btn-primary text-sm px-5 py-2.5"
          >
            {creating ? <RefreshCw className="w-4 h-4 animate-spin text-[#F6C23E]" /> : <Download className="w-4 h-4 text-[#F6C23E]" />}
            {creating ? 'Exporting...' : 'Create Backup'}
          </button>
        </div>
      </div>

      {/* Backup log */}
      <div className="vigo-card overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="font-display font-semibold text-slate-900">Backup History</h2>
        </div>
        {loading ? (
          <div className="py-12 text-center text-slate-400 text-sm">Loading...</div>
        ) : backups.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-sm">No backups exported yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5 text-left font-semibold">Date</th>
                <th className="px-5 py-3.5 text-left font-semibold">File</th>
                <th className="px-5 py-3.5 text-left font-semibold">Type</th>
                <th className="px-5 py-3.5 text-left font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {backups.map(b => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 text-slate-700 text-xs">{new Date(b.created_at).toLocaleString('en-IE')}</td>
                  <td className="px-5 py-3.5 text-slate-600 font-mono text-xs">{b.file_name ?? '—'}</td>
                  <td className="px-5 py-3.5">
                    <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${b.type === 'scheduled' ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-slate-100 text-slate-600'}`}>{b.type}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium">
                      {statusIcon(b.status)}
                      <span className="text-slate-700 capitalize">{b.status}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
