import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';
import {
  Lock, Mail, Eye, EyeOff, UserPlus, LogIn,
  AlertTriangle, ExternalLink, ShieldCheck, FileText, Globe2
} from 'lucide-react';

export default function Login() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isFetchError, setIsFetchError] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsFetchError(false);
    setLoading(true);

    if (!isSupabaseConfigured) {
      setError('Supabase credentials are not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.');
      setLoading(false);
      return;
    }

    let result: { error: string | null };
    if (mode === 'login') {
      result = await signIn(email, password);
      if (!result.error) {
        window.location.href = '/dashboard';
        return;
      }
    } else {
      if (!fullName.trim()) { setError('Full name is required'); setLoading(false); return; }
      result = await signUp(email, password, fullName);
      if (!result.error) {
        setSuccess('Account created successfully! If email verification is enabled on your Supabase project, check your email to confirm before signing in.');
        setMode('login');
      }
    }

    if (result.error) {
      if (result.error.toLowerCase().includes('failed to fetch')) {
        setIsFetchError(true);
        setError('Failed to fetch: Unable to reach the Supabase backend.');
      } else {
        setError(result.error);
      }
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-[#F4F7FB] grid lg:grid-cols-12">
      {/* Left Brand Showcase (Desktop) */}
      <div className="hidden lg:flex lg:col-span-5 xl:col-span-6 relative overflow-hidden bg-gradient-to-br from-[#051226] via-[#092246] to-[#0D3162] text-white p-12 flex-col justify-between">
        {/* Ambient glows */}
        <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 bg-amber-400/15 rounded-full blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-24 w-96 h-96 bg-sky-500/15 rounded-full blur-3xl" />

        {/* Top badge */}
        <div className="relative flex items-center gap-2.5">
          <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-amber-200 backdrop-blur-sm">
            <Globe2 className="w-3.5 h-3.5 text-[#F6C23E]" />
            Vigo Immigration Portal
          </span>
        </div>

        {/* Center Logo & Tagline */}
        <div className="relative my-auto max-w-md">
          <div className="inline-flex bg-white p-5 rounded-3xl shadow-2xl ring-4 ring-amber-400/20 mb-8">
            <img
              src="/vigo-logo.png"
              alt="Vigo Immigration — Turning visa into visions"
              className="w-44 h-44 object-contain"
            />
          </div>
          <h1 className="font-display text-3xl xl:text-4xl font-bold tracking-tight leading-tight">
            Turning Visa Into <span className="text-[#F6C23E]">Visions</span>
          </h1>
          <p className="text-slate-300/85 mt-3 text-sm leading-relaxed">
            Centralized immigration consultancy workspace for client records, passport alerts, invoicing, and verified client communications.
          </p>
        </div>

        {/* Bottom capability pills */}
        <div className="relative grid grid-cols-3 gap-3 pt-6 border-t border-white/10">
          <div className="bg-white/[0.06] border border-white/10 rounded-xl p-3 backdrop-blur-sm">
            <ShieldCheck className="w-4 h-4 text-[#F6C23E] mb-1.5" />
            <p className="text-xs font-semibold">Role Protected</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Super Admin access</p>
          </div>
          <div className="bg-white/[0.06] border border-white/10 rounded-xl p-3 backdrop-blur-sm">
            <FileText className="w-4 h-4 text-[#F6C23E] mb-1.5" />
            <p className="text-xs font-semibold">Case & Invoicing</p>
            <p className="text-[11px] text-slate-400 mt-0.5">End-to-end tracking</p>
          </div>
          <div className="bg-white/[0.06] border border-white/10 rounded-xl p-3 backdrop-blur-sm">
            <Mail className="w-4 h-4 text-[#F6C23E] mb-1.5" />
            <p className="text-xs font-semibold">Direct Webmail</p>
            <p className="text-[11px] text-slate-400 mt-0.5">info@vigoimmigration.lk</p>
          </div>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="lg:col-span-7 xl:col-span-6 flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md">
          {/* Mobile Logo Header */}
          <div className="text-center mb-7 lg:hidden">
            <div className="inline-flex bg-white p-3.5 rounded-2xl shadow-elevated ring-1 ring-slate-200 mb-3">
              <img
                src="/vigo-logo.png"
                alt="Vigo Immigration"
                className="w-24 h-24 object-contain"
              />
            </div>
            <h1 className="font-display text-xl font-bold text-[#071B36]">Vigo Immigration</h1>
            <p className="text-slate-500 text-xs mt-0.5">Turning visa into visions</p>
          </div>

          <div className="bg-white rounded-3xl shadow-elevated border border-slate-200/80 p-7 sm:p-9">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                {mode === 'login' ? 'Welcome back' : 'Staff Registration'}
              </h2>
              <p className="text-slate-500 text-sm mt-1">
                {mode === 'login'
                  ? 'Sign in to access your case management workspace.'
                  : 'Create an account to request workspace access.'}
              </p>
            </div>

            {/* Segmented Toggle */}
            <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl mb-6">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); setSuccess(''); setIsFetchError(false); }}
                className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                  mode === 'login'
                    ? 'bg-white text-[#071B36] shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('signup'); setError(''); setSuccess(''); setIsFetchError(false); }}
                className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                  mode === 'signup'
                    ? 'bg-white text-[#071B36] shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Create Account
              </button>
            </div>

            {!isSupabaseConfigured && (
              <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm rounded-xl p-3.5 mb-4 flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Configuration Missing</p>
                  <p className="text-xs text-amber-700 mt-0.5">
                    Supabase credentials are not found in your <code>.env</code> file. Please configure <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>.
                  </p>
                </div>
              </div>
            )}

            {success && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-xl p-3.5 mb-4">
                {success}
              </div>
            )}

            {error && (
              <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl p-3.5 mb-4 space-y-2">
                <div className="font-medium">{error}</div>
                {isFetchError && (
                  <div className="text-xs text-rose-600 leading-relaxed border-t border-rose-200 pt-2 space-y-1">
                    <p className="font-semibold text-rose-700">Why this happens:</p>
                    <p>• <strong>Paused Project:</strong> Supabase free projects automatically pause after 7 days of inactivity.</p>
                    <p>• <strong>Network Block:</strong> An ad blocker, firewall, or VPN may be blocking connections to <code>supabase.co</code>.</p>
                    <p>• <strong>Invalid Credentials:</strong> Verify your <code>.env</code> credentials.</p>
                    <a
                      href="https://supabase.com/dashboard"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#0E2E5C] hover:underline font-semibold mt-1"
                    >
                      Open Supabase Dashboard <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
                  <div className="relative">
                    <UserPlus className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      className="vigo-input pl-10"
                      placeholder="Jane Smith"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="vigo-input pl-10"
                    placeholder="you@vigoimmigration.lk"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="vigo-input pl-10 pr-10"
                    placeholder="••••••••"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(v => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full vigo-btn-primary py-3 text-sm mt-2"
              >
                {loading ? (
                  <span className="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : mode === 'login' ? (
                  <><LogIn className="w-4 h-4 text-[#F6C23E]" /> Sign In to Workspace</>
                ) : (
                  <><UserPlus className="w-4 h-4 text-[#F6C23E]" /> Create Staff Account</>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
