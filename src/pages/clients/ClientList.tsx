import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Client, Category, StaffProfile } from '../../lib/types';
import { STATUS_COLORS, CLIENT_STATUSES, formatDate } from '../../lib/utils';
import { Plus, Search, X, Mail, Trash2, AlertTriangle, Users } from 'lucide-react';

export default function ClientList() {
  const [clients, setClients] = useState<Client[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [, setStaff] = useState<StaffProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [searchParams] = useSearchParams();
  const [deleting, setDeleting] = useState(false);
  const [confirmModal, setConfirmModal] = useState<{ open: boolean; ids: string[]; names: string[] }>({ open: false, ids: [], names: [] });

  useEffect(() => {
    supabase.from('categories').select('*').order('name').then(r => setCategories(r.data ?? []));
    supabase.from('staff_profiles').select('*').then(r => setStaff(r.data ?? []));
    void searchParams;
  }, [searchParams]);

  const loadClients = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from('clients')
      .select('*, personal_details(*), categories!clients_category_id_fkey(name), staff_profiles!clients_assigned_to_fkey(full_name)')
      .order('created_at', { ascending: false });

    if (statusFilter) q = q.eq('status', statusFilter);
    if (categoryFilter) q = q.eq('category_id', categoryFilter);

    const { data, error } = await q;
    if (error) {
      console.error('Error loading clients:', error);
    }
    let result = data ?? [];

    if (search.trim()) {
      const s = search.toLowerCase();
      result = result.filter(c => {
        const pd = c.personal_details as any;
        return (
          c.reg_no.toLowerCase().includes(s) ||
          (pd && `${pd.first_name} ${pd.last_name}`.toLowerCase().includes(s)) ||
          (pd?.email ?? '').toLowerCase().includes(s)
        );
      });
    }

    setClients(result);
    setLoading(false);
  }, [search, statusFilter, categoryFilter]);

  useEffect(() => { loadClients(); }, [loadClients]);

  function toggleSelect(id: string) {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === clients.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(clients.map(c => c.id)));
    }
  }

  function clearFilters() {
    setSearch('');
    setStatusFilter('');
    setCategoryFilter('');
  }

  const hasFilters = search || statusFilter || categoryFilter;

  function requestDeleteSingle(client: Client) {
    const pd = client.personal_details as any;
    const name = pd ? `${pd.first_name} ${pd.last_name}` : client.reg_no;
    setConfirmModal({ open: true, ids: [client.id], names: [name] });
  }

  function requestDeleteSelected() {
    const ids = Array.from(selected);
    const names = ids.map(id => {
      const c = clients.find(cl => cl.id === id);
      if (!c) return id;
      const pd = c.personal_details as any;
      return pd ? `${pd.first_name} ${pd.last_name}` : c.reg_no;
    });
    setConfirmModal({ open: true, ids, names });
  }

  async function handleConfirmDelete() {
    const ids = confirmModal.ids;
    if (ids.length === 0) return;
    setDeleting(true);
    const { error } = await supabase.from('clients').delete().in('id', ids);
    if (!error) {
      setSelected(prev => {
        const next = new Set(prev);
        ids.forEach(id => next.delete(id));
        return next;
      });
      await loadClients();
    }
    setDeleting(false);
    setConfirmModal({ open: false, ids: [], names: [] });
  }

  return (
    <div className="p-5 sm:p-7 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Client Directory</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Showing <strong className="text-slate-700">{clients.length}</strong> registered client record{clients.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Link to="/clients/new" className="vigo-btn-primary px-4 py-2.5 text-sm">
          <Plus className="w-4 h-4 text-[#F6C23E]" /> New Client
        </Link>
      </div>

      {/* Filters */}
      <div className="vigo-card p-4 mb-5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name, reg no., or email..."
            className="vigo-input pl-10 py-2"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="vigo-input w-auto py-2"
        >
          <option value="">All Statuses</option>
          {CLIENT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value)}
          className="vigo-input w-auto py-2"
        >
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800 text-xs font-semibold px-2.5 py-2 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-3.5 h-3.5" /> Clear
          </button>
        )}
        {selected.size > 0 && (
          <div className="flex items-center gap-2 ml-auto">
            <button
              onClick={requestDeleteSelected}
              className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors shadow-sm"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete ({selected.size})
            </button>
            <Link
              to={`/email?clients=${Array.from(selected).join(',')}`}
              className="vigo-btn-gold text-xs px-3.5 py-2"
            >
              <Mail className="w-3.5 h-3.5" /> Email ({selected.size})
            </Link>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="vigo-card overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-slate-400 text-sm">Loading client directory...</div>
        ) : clients.length === 0 ? (
          <div className="py-16 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <Users className="w-6 h-6" />
            </div>
            <p className="text-slate-600 font-medium text-sm">No clients found.</p>
            {hasFilters && (
              <button onClick={clearFilters} className="text-[#0E2E5C] font-semibold text-xs mt-2 hover:underline">
                Clear active filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3.5 w-10">
                    <input
                      type="checkbox"
                      checked={selected.size === clients.length && clients.length > 0}
                      onChange={toggleAll}
                      className="rounded border-slate-300 text-[#0E2E5C] focus:ring-amber-500/30"
                    />
                  </th>
                  <th className="px-4 py-3.5 text-left font-semibold">Reg No.</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Client</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Category</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Status</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Assigned To</th>
                  <th className="px-4 py-3.5 text-left font-semibold">Date</th>
                  <th className="px-4 py-3.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {clients.map(client => {
                  const pd = client.personal_details as any;
                  const name = pd ? `${pd.first_name} ${pd.last_name}` : '—';
                  const sp = client.staff_profiles as any;
                  return (
                    <tr key={client.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          checked={selected.has(client.id)}
                          onChange={() => toggleSelect(client.id)}
                          className="rounded border-slate-300 text-[#0E2E5C] focus:ring-amber-500/30"
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-mono text-xs bg-slate-100 text-slate-700 font-medium px-2.5 py-1 rounded-lg border border-slate-200/60">
                          {client.reg_no}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#071B36] to-[#153E75] text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
                            {name !== '—' ? name.charAt(0).toUpperCase() : 'C'}
                          </div>
                          <div>
                            <Link to={`/clients/${client.id}`} className="font-semibold text-slate-800 group-hover:text-[#0E2E5C] transition-colors">
                              {name}
                            </Link>
                            {pd?.email && <p className="text-xs text-slate-400 mt-0.5">{pd.email}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 text-xs font-medium">{(client as any).categories?.name ?? '—'}</td>
                      <td className="px-4 py-3.5">
                        <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${STATUS_COLORS[client.status]}`}>
                          {client.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 text-xs">{sp?.full_name ?? '—'}</td>
                      <td className="px-4 py-3.5 text-slate-500 text-xs">{formatDate(client.case_date)}</td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/clients/${client.id}`}
                            className="text-[#0E2E5C] hover:bg-slate-100 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors"
                          >
                            View
                          </Link>
                          <button
                            onClick={(e) => { e.stopPropagation(); requestDeleteSingle(client); }}
                            className="text-slate-400 hover:text-rose-600 transition-colors p-1.5 rounded-lg hover:bg-rose-50"
                            title="Delete client"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {confirmModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-[#071B36]/55 backdrop-blur-sm" onClick={() => !deleting && setConfirmModal({ open: false, ids: [], names: [] })} />
          <div className="relative bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md mx-4 p-6 animate-fade-in">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-11 h-11 bg-rose-100 rounded-2xl flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Delete {confirmModal.ids.length === 1 ? 'Client' : `${confirmModal.ids.length} Clients`}
                </h3>
                <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                  This will permanently delete {confirmModal.ids.length === 1 ? 'this client' : 'these clients'} and all associated records (personal details, passport, documents, invoices, remarks). This action cannot be undone.
                </p>
                {confirmModal.names.length <= 5 && (
                  <div className="mt-3 space-y-1.5">
                    {confirmModal.names.map((name, i) => (
                      <div key={i} className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200/70 px-3 py-2 rounded-xl">
                        {name}
                      </div>
                    ))}
                  </div>
                )}
                {confirmModal.names.length > 5 && (
                  <p className="mt-2 text-xs text-slate-400">
                    {confirmModal.names.slice(0, 3).join(', ')} and {confirmModal.names.length - 3} more...
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 mt-6">
              <button
                onClick={() => setConfirmModal({ open: false, ids: [], names: [] })}
                disabled={deleting}
                className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-colors disabled:bg-rose-400 shadow-sm"
              >
                {deleting ? (
                  <span className="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
