import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Client } from '../lib/types';
import { STATUS_COLORS } from '../lib/utils';
import {
  Users, FileText, TrendingUp, AlertTriangle,
  Plus, Clock, CheckCircle, ArrowRight, Mail, Sparkles
} from 'lucide-react';

interface Stats {
  total: number;
  active: number;
  approved: number;
  expiringPassports: number;
  pendingInvoices: number;
  newThisMonth: number;
}

interface StatCard {
  label: string;
  value: number;
  icon: React.ElementType;
  color: string;
  bg: string;
  accent: string;
}

const PIPELINE_STEPS: { label: string; statuses: string[]; barColor: string; dotColor: string }[] = [
  { label: 'New', statuses: ['New'], barColor: 'bg-sky-500', dotColor: 'bg-sky-500' },
  { label: 'In Progress', statuses: ['In Progress'], barColor: 'bg-amber-500', dotColor: 'bg-amber-500' },
  { label: 'Pending Docs', statuses: ['Pending Documents'], barColor: 'bg-orange-500', dotColor: 'bg-orange-500' },
  { label: 'Submitted', statuses: ['Submitted'], barColor: 'bg-indigo-500', dotColor: 'bg-indigo-500' },
  { label: 'Approved', statuses: ['Approved'], barColor: 'bg-emerald-500', dotColor: 'bg-emerald-500' },
];

export default function Dashboard() {
  const { profile } = useAuth();
  const [stats, setStats] = useState<Stats>({ total: 0, active: 0, approved: 0, expiringPassports: 0, pendingInvoices: 0, newThisMonth: 0 });
  const [allClients, setAllClients] = useState<Client[]>([]);
  const [recentClients, setRecentClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [clientsRes, passportRes, invoiceRes] = await Promise.all([
        supabase
          .from('clients')
          .select('*, personal_details(first_name, last_name), categories!clients_category_id_fkey(name)')
          .order('created_at', { ascending: false }),
        supabase.from('passport_details').select('expiry_date').lt('expiry_date', new Date(Date.now() + 90 * 86400000).toISOString()),
        supabase.from('invoices').select('id').in('status', ['Draft', 'Sent', 'Overdue']),
      ]);

      const clients: Client[] = clientsRes.data ?? [];
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

      setAllClients(clients);
      setStats({
        total: clients.length,
        active: clients.filter(c => ['New', 'In Progress', 'Pending Documents', 'Submitted'].includes(c.status)).length,
        approved: clients.filter(c => c.status === 'Approved').length,
        expiringPassports: passportRes.data?.length ?? 0,
        pendingInvoices: invoiceRes.data?.length ?? 0,
        newThisMonth: clients.filter(c => c.created_at >= monthStart).length,
      });

      setRecentClients(clients.slice(0, 7));
      setLoading(false);
    }
    load();
  }, []);

  const cards: StatCard[] = [
    { label: 'Total Clients', value: stats.total, icon: Users, color: 'text-[#0E2E5C]', bg: 'bg-sky-50', accent: 'bg-[#0E2E5C]' },
    { label: 'Active Cases', value: stats.active, icon: TrendingUp, color: 'text-amber-700', bg: 'bg-amber-50', accent: 'bg-amber-500' },
    { label: 'Approved', value: stats.approved, icon: CheckCircle, color: 'text-emerald-700', bg: 'bg-emerald-50', accent: 'bg-emerald-500' },
    { label: 'Expiring Passports', value: stats.expiringPassports, icon: AlertTriangle, color: 'text-rose-700', bg: 'bg-rose-50', accent: 'bg-rose-500' },
    { label: 'Pending Invoices', value: stats.pendingInvoices, icon: FileText, color: 'text-orange-700', bg: 'bg-orange-50', accent: 'bg-orange-500' },
    { label: 'New This Month', value: stats.newThisMonth, icon: Clock, color: 'text-indigo-700', bg: 'bg-indigo-50', accent: 'bg-indigo-500' },
  ];

  if (loading) return <LoadingSkeleton />;

  const firstName = profile?.full_name?.split(' ')[0] || 'Consultant';

  return (
    <div className="p-5 sm:p-7 max-w-7xl mx-auto space-y-6">
      {/* Executive Welcome Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#06162E] via-[#0B254A] to-[#11366B] text-white p-6 sm:p-8 shadow-elevated">
        <div className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 bg-amber-400/15 rounded-full blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 w-64 h-64 bg-sky-400/10 rounded-full blur-3xl" />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-medium text-amber-200 mb-3">
              <Sparkles className="w-3 h-3 text-[#F6C23E]" />
              {new Date().toLocaleDateString('en-IE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Welcome back, <span className="text-[#F6C23E]">{firstName}</span>
            </h1>
            <p className="text-slate-300/85 text-sm mt-1.5 max-w-xl">
              You currently have <strong className="text-white">{stats.active}</strong> active immigration cases in progress and <strong className="text-white">{stats.pendingInvoices}</strong> pending invoices.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link to="/clients/new" className="vigo-btn-gold px-4 py-2.5 text-sm">
              <Plus className="w-4 h-4" /> Register New Client
            </Link>
            <Link
              to="/invoices/new"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-medium backdrop-blur-sm transition-colors"
            >
              <FileText className="w-4 h-4 text-[#F6C23E]" /> New Invoice
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {cards.map(({ label, value, icon: Icon, color, bg, accent }) => (
          <div
            key={label}
            className="vigo-card relative overflow-hidden p-4 hover:-translate-y-0.5 hover:shadow-elevated"
          >
            <span className={`absolute top-0 left-0 right-0 h-1 ${accent} opacity-80`} />
            <div className={`w-10 h-10 ${bg} rounded-xl flex items-center justify-center mb-3`}>
              <Icon className={`w-5 h-5 ${color}`} />
            </div>
            <p className="font-display text-2xl font-bold text-slate-900 tracking-tight">{value}</p>
            <p className="text-xs font-medium text-slate-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Case Pipeline Overview */}
      {allClients.length > 0 && (
        <div className="vigo-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="font-display font-semibold text-sm text-slate-800">Case Pipeline Distribution</h2>
            <span className="text-xs text-slate-400">{allClients.length} total cases</span>
          </div>
          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex gap-0.5">
            {PIPELINE_STEPS.map(step => {
              const count = allClients.filter(c => step.statuses.includes(c.status)).length;
              const pct = allClients.length > 0 ? (count / allClients.length) * 100 : 0;
              if (pct === 0) return null;
              return (
                <div
                  key={step.label}
                  style={{ width: `${pct}%` }}
                  className={`${step.barColor} h-full transition-all duration-500`}
                  title={`${step.label}: ${count}`}
                />
              );
            })}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 mt-3">
            {PIPELINE_STEPS.map(step => {
              const count = allClients.filter(c => step.statuses.includes(c.status)).length;
              return (
                <div key={step.label} className="flex items-center gap-1.5 text-xs text-slate-600">
                  <span className={`w-2 h-2 rounded-full ${step.dotColor}`} />
                  <span>{step.label}:</span>
                  <strong className="text-slate-800">{count}</strong>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Clients */}
        <div className="lg:col-span-2 vigo-card overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <div>
              <h2 className="font-display font-semibold text-slate-900">Recent Clients</h2>
              <p className="text-xs text-slate-400 mt-0.5">Latest registered immigration cases</p>
            </div>
            <Link
              to="/clients"
              className="text-xs font-semibold text-[#0E2E5C] hover:text-amber-700 inline-flex items-center gap-1 bg-slate-100 hover:bg-amber-50 px-3 py-1.5 rounded-lg transition-colors"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100/80">
            {recentClients.length === 0 && (
              <p className="text-slate-400 text-sm text-center py-12">No clients registered yet.</p>
            )}
            {recentClients.map(client => {
              const pd = client.personal_details as any;
              const name = pd ? `${pd.first_name} ${pd.last_name}` : 'Unnamed Client';
              return (
                <Link
                  key={client.id}
                  to={`/clients/${client.id}`}
                  className="flex items-center gap-4 px-6 py-3.5 hover:bg-slate-50/90 transition-colors group"
                >
                  <div className="w-10 h-10 bg-gradient-to-br from-[#071B36] to-[#153E75] text-white rounded-xl flex items-center justify-center flex-shrink-0 font-semibold text-sm shadow-sm">
                    {name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 group-hover:text-[#0E2E5C] truncate transition-colors">
                      {name}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="font-mono text-[11px] text-slate-500">{client.reg_no}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-xs text-slate-500 truncate">{(client as any).categories?.name ?? 'General'}</span>
                    </div>
                  </div>
                  <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${STATUS_COLORS[client.status]}`}>
                    {client.status}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Quick Actions & Alerts */}
        <div className="space-y-4">
          <div className="vigo-card p-5">
            <h2 className="font-display font-semibold text-slate-900 mb-3">Quick Actions</h2>
            <div className="space-y-2">
              <Link
                to="/clients/new"
                className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:border-amber-300/70 hover:bg-amber-50/40 text-slate-700 hover:text-[#071B36] transition-all text-sm font-medium group"
              >
                <div className="w-8 h-8 rounded-lg bg-sky-50 text-[#0E2E5C] flex items-center justify-center group-hover:bg-[#071B36] group-hover:text-[#F6C23E] transition-colors">
                  <Users className="w-4 h-4" />
                </div>
                <span>Register New Client</span>
              </Link>
              <Link
                to="/invoices/new"
                className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:border-amber-300/70 hover:bg-amber-50/40 text-slate-700 hover:text-[#071B36] transition-all text-sm font-medium group"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <FileText className="w-4 h-4" />
                </div>
                <span>Create Invoice</span>
              </Link>
              <Link
                to="/email"
                className="flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:border-amber-300/70 hover:bg-amber-50/40 text-slate-700 hover:text-[#071B36] transition-all text-sm font-medium group"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center group-hover:bg-amber-500 group-hover:text-[#071B36] transition-colors">
                  <Mail className="w-4 h-4" />
                </div>
                <span>Compose Client Email</span>
              </Link>
            </div>
          </div>

          {stats.expiringPassports > 0 && (
            <div className="rounded-2xl bg-gradient-to-br from-rose-50 to-amber-50/50 border border-rose-200/80 p-5 shadow-card">
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <h3 className="font-display font-semibold text-rose-900 text-sm">Attention Required</h3>
              </div>
              <p className="text-rose-800/90 text-xs leading-relaxed">
                <strong>{stats.expiringPassports}</strong> passport{stats.expiringPassports > 1 ? 's are' : ' is'} expiring within the next 90 days.
              </p>
              <Link
                to="/clients?filter=expiring"
                className="inline-flex items-center gap-1 text-rose-700 text-xs font-semibold hover:underline mt-3"
              >
                Review affected clients <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="p-6 max-w-7xl mx-auto animate-pulse space-y-6">
      <div className="h-40 bg-slate-200/80 rounded-3xl" />
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-white rounded-2xl border border-slate-200 p-4 h-28" />
        ))}
      </div>
    </div>
  );
}
