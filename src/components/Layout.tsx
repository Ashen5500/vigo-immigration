import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import {
  LayoutDashboard, Users, FileText, Mail,
  Settings, Database, Menu, X, LogOut, ChevronRight,
  Bell, User, Plus, Sparkles
} from 'lucide-react';

const NAV = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/clients', label: 'Clients', icon: Users },
  { path: '/invoices', label: 'Invoices', icon: FileText },
  { path: '/email', label: 'Email', icon: Mail },
  { path: '/backup', label: 'Backup', icon: Database },
  { path: '/settings', label: 'Settings', icon: Settings },
];

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Executive Overview',
  '/clients/new': 'Register New Client',
  '/clients': 'Client Directory',
  '/invoices/new': 'Create Invoice',
  '/invoices': 'Billing & Invoices',
  '/email': 'Client Communications',
  '/backup': 'Data Backup & Export',
  '/settings': 'System Settings',
};

function getPageTitle(pathname: string): string {
  const match = Object.keys(PAGE_TITLES).find(prefix => pathname.startsWith(prefix));
  return match ? PAGE_TITLES[match] : 'Vigo Immigration';
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const { profile, user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const isAdminOrSuper = profile?.role === 'super_admin' || profile?.role === 'admin';

  useEffect(() => {
    if (isAdminOrSuper) {
      supabase
        .from('staff_profiles')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending')
        .then(({ count }) => {
          if (count !== null) setPendingCount(count);
        });
    }
  }, [isAdminOrSuper, location.pathname]);

  async function handleSignOut() {
    await signOut();
    navigate('/login');
  }

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex">
      {/* Sidebar overlay (mobile) */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-[#071B36]/60 backdrop-blur-xs z-20 lg:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-68 lg:w-64 bg-gradient-to-b from-[#06152C] via-[#092042] to-[#06152C] z-30 flex flex-col border-r border-white/10 shadow-2xl transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen lg:flex`}
      >
        {/* Subtle decorative gold glow */}
        <div className="pointer-events-none absolute top-0 right-0 w-40 h-40 bg-amber-400/10 rounded-full blur-3xl" />

        {/* Logo Header */}
        <div className="relative px-4 pt-5 pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white rounded-xl p-1 shadow-md ring-1 ring-amber-400/40 flex items-center justify-center flex-shrink-0 overflow-hidden">
              <img
                src="/vigo-logo.png"
                alt="Vigo Immigration"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-white font-display font-bold text-sm tracking-tight leading-tight">
                VIGO <span className="text-[#F6C23E]">IMMIGRATION</span>
              </p>
              <p className="text-slate-300/70 text-[11px] mt-0.5 truncate">
                Turning visa into visions
              </p>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="ml-auto text-slate-400 hover:text-white lg:hidden p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="relative flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400/70">
            Workspace
          </p>
          {NAV.map(({ path, label, icon: Icon }) => {
            const active = location.pathname.startsWith(path);
            return (
              <Link
                key={path}
                to={path}
                onClick={() => setSidebarOpen(false)}
                className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group ${
                  active
                    ? 'bg-white/10 text-white border border-white/15 shadow-sm'
                    : 'text-slate-300/75 hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-[#F6C23E] to-[#D99B16]" />
                )}
                <Icon
                  className={`w-4.5 h-4.5 flex-shrink-0 transition-colors ${
                    active ? 'text-[#F6C23E]' : 'text-slate-400 group-hover:text-slate-200'
                  }`}
                  size={18}
                />
                <span className="flex-1">{label}</span>
                {path === '/settings' && pendingCount > 0 && (
                  <span className="bg-amber-500 text-[#071B36] text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                    {pendingCount}
                  </span>
                )}
                {active && <ChevronRight className="ml-auto w-4 h-4 text-[#F6C23E]/80" />}
              </Link>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="relative p-3 border-t border-white/10">
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.05] border border-white/10">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-xs shadow-sm ${
                profile?.role === 'super_admin'
                  ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-[#071B36]'
                  : 'bg-gradient-to-br from-sky-500 to-blue-700 text-white'
              }`}
            >
              {profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : <User className="w-4 h-4" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-white text-xs font-semibold truncate">{profile?.full_name ?? user?.email}</p>
              {profile?.role === 'super_admin' ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#F6C23E] mt-0.5">
                  <Sparkles className="w-2.5 h-2.5" /> Super Admin
                </span>
              ) : profile?.role === 'admin' ? (
                <span className="inline-block text-[10px] font-semibold text-sky-300 mt-0.5">
                  Admin
                </span>
              ) : (
                <p className="text-slate-400 text-[11px] capitalize mt-0.5">{profile?.role ?? 'Consultant'}</p>
              )}
            </div>
            <button
              onClick={handleSignOut}
              title="Sign out"
              className="text-slate-400 hover:text-rose-400 p-1.5 rounded-lg hover:bg-white/5 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-10 bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-7 py-3.5 flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-slate-600 hover:text-slate-900 lg:hidden p-1.5 rounded-lg hover:bg-slate-100"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="hidden sm:block">
            <h2 className="font-display font-semibold text-sm text-slate-800">
              {getPageTitle(location.pathname)}
            </h2>
          </div>

          <div className="flex-1" />

          <Link
            to="/clients/new"
            className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-[#071B36] hover:bg-[#0E2E5C] text-white shadow-sm transition-all"
          >
            <Plus className="w-3.5 h-3.5 text-[#F6C23E]" />
            New Client
          </Link>

          <Link
            to="/settings"
            title={pendingCount > 0 ? `${pendingCount} pending approvals` : 'Notifications & Settings'}
            className="relative p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
          >
            <Bell className="w-4.5 h-4.5" size={18} />
            {pendingCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-amber-500 ring-2 ring-white rounded-full" />
            )}
          </Link>

          <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                profile?.role === 'super_admin'
                  ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300/70'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : <User className="w-4 h-4" />}
            </div>
            <div className="hidden md:block leading-tight">
              <p className="text-xs font-semibold text-slate-800">{profile?.full_name ?? 'Staff'}</p>
              <p className="text-[10px] text-slate-400 capitalize">{profile?.role?.replace('_', ' ') ?? 'User'}</p>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
