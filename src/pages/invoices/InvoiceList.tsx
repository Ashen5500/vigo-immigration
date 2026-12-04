import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Invoice } from '../../lib/types';
import { INVOICE_STATUS_COLORS, INVOICE_STATUSES, formatDate, formatCurrency } from '../../lib/utils';
import { Plus, Search, FileText, X, TrendingUp, CheckCircle2, Clock } from 'lucide-react';

export default function InvoiceList() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('invoices')
        .select('*, clients(personal_details(first_name, last_name), reg_no)')
        .order('created_at', { ascending: false });
      setInvoices(data ?? []);
      setLoading(false);
    }
    load();
  }, []);

  const filtered = invoices.filter(inv => {
    const client = (inv as any).clients;
    const pd = client?.personal_details;
    const name = pd ? `${pd.first_name} ${pd.last_name}` : '';
    const matchSearch = !search || inv.invoice_no.toLowerCase().includes(search.toLowerCase()) || name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || inv.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const totals = {
    total: filtered.reduce((s, i) => s + Number(i.total), 0),
    paid: filtered.filter(i => i.status === 'Paid').reduce((s, i) => s + Number(i.total), 0),
    outstanding: filtered.filter(i => ['Sent', 'Overdue'].includes(i.status)).reduce((s, i) => s + Number(i.total), 0),
  };

  return (
    <div className="p-5 sm:p-7 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Billing & Invoices</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Managing <strong className="text-slate-700">{filtered.length}</strong> invoice{filtered.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Link to="/invoices/new" className="vigo-btn-primary text-sm px-4 py-2.5">
          <Plus className="w-4 h-4 text-[#F6C23E]" /> New Invoice
        </Link>
      </div>

      {/* Summary cards */}
      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <div className="vigo-card relative overflow-hidden p-5">
          <span className="absolute top-0 left-0 right-0 h-1 bg-[#0E2E5C]" />
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Invoiced</p>
            <TrendingUp className="w-4 h-4 text-[#0E2E5C]" />
          </div>
          <p className="font-display text-2xl font-bold text-slate-900">{formatCurrency(totals.total)}</p>
        </div>
        <div className="vigo-card relative overflow-hidden p-5">
          <span className="absolute top-0 left-0 right-0 h-1 bg-emerald-500" />
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Collected (Paid)</p>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-display text-2xl font-bold text-emerald-700">{formatCurrency(totals.paid)}</p>
        </div>
        <div className="vigo-card relative overflow-hidden p-5">
          <span className="absolute top-0 left-0 right-0 h-1 bg-amber-500" />
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Outstanding</p>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="font-display text-2xl font-bold text-amber-700">{formatCurrency(totals.outstanding)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="vigo-card p-4 mb-5 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search invoice no. or client name..."
            className="vigo-input pl-10 py-2"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="vigo-input w-auto py-2"
        >
          <option value="">All Statuses</option>
          {INVOICE_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        {(search || statusFilter) && (
          <button
            onClick={() => { setSearch(''); setStatusFilter(''); }}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 text-xs font-semibold px-2.5 py-2 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-3.5 h-3.5" /> Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="vigo-card overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-400 text-sm">Loading invoices...</div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <FileText className="w-6 h-6" />
            </div>
            <p className="text-slate-500 text-sm">No invoices found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3.5 text-left font-semibold">Invoice No.</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Client</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Issue Date</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Due Date</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Status</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Total</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(inv => {
                  const client = (inv as any).clients;
                  const pd = client?.personal_details;
                  const name = pd ? `${pd.first_name} ${pd.last_name}` : '—';
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3.5">
                        <span className="font-mono text-xs bg-slate-100 text-slate-700 font-medium px-2.5 py-1 rounded-lg border border-slate-200/60">
                          {inv.invoice_no}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-800">{name}</p>
                        <p className="text-xs text-slate-400 font-mono">{client?.reg_no}</p>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 text-xs">{formatDate(inv.issue_date)}</td>
                      <td className="px-4 py-3.5 text-slate-600 text-xs">{formatDate(inv.due_date)}</td>
                      <td className="px-4 py-3.5">
                        <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${INVOICE_STATUS_COLORS[inv.status]}`}>{inv.status}</span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-display font-bold text-slate-900">{formatCurrency(Number(inv.total))}</td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          to={`/invoices/${inv.id}`}
                          className="text-[#0E2E5C] hover:bg-slate-100 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
