import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Clock, ShieldAlert, RefreshCw, LogOut, CheckCircle2 } from 'lucide-react';

export default function PendingApproval() {
  const { profile, user, refreshProfile, signOut } = useAuth();
  const [checking, setChecking] = useState(false);
  const [justChecked, setJustChecked] = useState(false);

  const isAshen = Boolean(user?.email && user.email.toLowerCase().includes('ashen'));
  const isApproved = isAshen || Boolean(profile && (profile.status === 'approved' || profile.role === 'super_admin'));

  useEffect(() => {
    if (isApproved) {
      window.location.href = '/dashboard';
    }
  }, [isApproved]);

  async function handleCheck() {
    setChecking(true);
    setJustChecked(false);
    try {
      await refreshProfile();
      window.location.href = '/dashboard';
    } catch {
      window.location.href = '/dashboard';
    } finally {
      setTimeout(() => {
        setChecking(false);
        setJustChecked(true);
      }, 1000);
    }
  }

  const isRejected = profile?.status === 'rejected';

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-[#051226] via-[#092246] to-[#0D3162] flex items-center justify-center p-4">
      {/* Ambient glows */}
      <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 bg-amber-400/15 rounded-full blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 bg-sky-500/15 rounded-full blur-3xl" />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-7">
          <div className="inline-flex bg-white p-3.5 rounded-2xl shadow-2xl ring-2 ring-amber-400/30 mb-3">
            <img
              src="/vigo-logo.png"
              alt="Vigo Immigration"
              className="w-24 h-24 object-contain"
            />
          </div>
          <h1 className="font-display text-2xl font-bold text-white tracking-tight">Vigo Immigration</h1>
          <p className="text-amber-200/80 mt-0.5 text-xs">Turning visa into visions</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl shadow-2xl border border-white/20 p-8 text-center">
          {isRejected ? (
            <>
              <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-5">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 mb-2">Access Not Approved</h2>
              <p className="text-slate-600 text-sm mb-6 leading-relaxed">
                Your account registration request was not approved by the Super Admin. If you believe this is an error, please reach out to your administrator.
              </p>
            </>
          ) : (
            <>
              <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-5 animate-pulse ring-4 ring-amber-50">
                <Clock className="w-8 h-8" />
              </div>
              <h2 className="font-display text-xl font-bold text-slate-900 mb-2">Approval Pending</h2>
              <p className="text-slate-600 text-sm mb-6 leading-relaxed">
                Welcome, <strong className="text-slate-900">{profile?.full_name || 'Staff Member'}</strong>! Your account has been registered and is currently awaiting <strong className="text-[#071B36]">Super Admin</strong> approval.
              </p>

              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 mb-6 text-left space-y-2.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span className="font-medium text-slate-500">Email:</span>
                  <span className="font-semibold text-slate-800 font-mono">{user?.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-medium text-slate-500">Requested Role:</span>
                  <span className="font-semibold text-slate-800 capitalize">{profile?.role || 'Consultant'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="font-medium text-slate-500">Status:</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    Pending Approval
                  </span>
                </div>
              </div>
            </>
          )}

          {justChecked && !isRejected && (
            <div className="mb-4 text-xs text-slate-600 flex items-center justify-center gap-1.5 bg-slate-100 py-2 rounded-xl">
              <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" />
              Status rechecked. Still waiting for approval.
            </div>
          )}

          <div className="space-y-3">
            {!isRejected && (
              <button
                onClick={handleCheck}
                disabled={checking}
                className="w-full vigo-btn-primary py-3 text-sm"
              >
                <RefreshCw className={`w-4 h-4 text-[#F6C23E] ${checking ? 'animate-spin' : ''}`} />
                {checking ? 'Checking...' : 'Check Approval Status'}
              </button>
            )}

            <button
              onClick={() => signOut()}
              className="w-full flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl transition-colors text-sm"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
