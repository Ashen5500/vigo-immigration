import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { Category, StaffProfile, UserRole } from '../../lib/types';
import { getEmailConfig, saveEmailConfig, sendEmail, EmailConfig } from '../../lib/email';
import {
  Plus, Trash2, Settings as SettingsIcon, Check, X,
  ShieldCheck, UserCheck, AlertCircle, Clock, Mail, Send, ExternalLink, Key
} from 'lucide-react';

export default function SettingsPage() {
  const { profile } = useAuth();
  const [searchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [staff, setStaff] = useState<StaffProfile[]>([]);
  const [newCategory, setNewCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'categories' | 'staff' | 'email'>(
    searchParams.get('tab') === 'email' ? 'email' : 'categories'
  );
  const [savingCat, setSavingCat] = useState(false);
  const [actionMsg, setActionMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [emailForm, setEmailForm] = useState<EmailConfig>(getEmailConfig());
  const [testEmail, setTestEmail] = useState('');
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; msg: string } | null>(null);

  const isSuperAdmin = profile?.role === 'super_admin';
  const isAdminOrSuper = isSuperAdmin || profile?.role === 'admin';

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    const [cats, st] = await Promise.all([
      supabase.from('categories').select('*').order('name'),
      supabase.from('staff_profiles').select('*').order('created_at', { ascending: false }),
    ]);
    setCategories(cats.data ?? []);
    setStaff(st.data ?? []);
    setLoading(false);
  }

  function showFeedback(type: 'success' | 'error', text: string) {
    setActionMsg({ type, text });
    setTimeout(() => setActionMsg(null), 4000);
  }

  async function addCategory() {
    if (!newCategory.trim()) return;
    setSavingCat(true);
    const { data, error } = await supabase.from('categories').insert({ name: newCategory.trim() }).select().single();
    if (error) {
      showFeedback('error', error.message);
    } else if (data) {
      setCategories(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
      showFeedback('success', 'Category added successfully');
      setNewCategory('');
    }
    setSavingCat(false);
  }

  async function deleteCategory(id: string) {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) {
      showFeedback('error', error.message);
    } else {
      setCategories(prev => prev.filter(c => c.id !== id));
      showFeedback('success', 'Category removed');
    }
  }

  async function approveStaff(id: string, role: UserRole = 'consultant') {
    const { error } = await supabase
      .from('staff_profiles')
      .update({ status: 'approved', role })
      .eq('id', id);

    if (error) {
      showFeedback('error', error.message);
    } else {
      setStaff(prev => prev.map(s => s.id === id ? { ...s, status: 'approved', role } : s));
      showFeedback('success', 'Participant approved successfully');
    }
  }

  async function rejectStaff(id: string) {
    const { error } = await supabase
      .from('staff_profiles')
      .update({ status: 'rejected' })
      .eq('id', id);

    if (error) {
      showFeedback('error', error.message);
    } else {
      setStaff(prev => prev.map(s => s.id === id ? { ...s, status: 'rejected' } : s));
      showFeedback('success', 'Participant marked as rejected');
    }
  }

  async function updateStaffRole(id: string, role: UserRole) {
    const target = staff.find(s => s.id === id);
    if (target?.role === 'super_admin' && role !== 'super_admin') {
      const superCount = staff.filter(s => s.role === 'super_admin').length;
      if (superCount <= 1) {
        showFeedback('error', 'Cannot demote the only Super Admin.');
        return;
      }
    }

    const { error } = await supabase.from('staff_profiles').update({ role }).eq('id', id);
    if (error) {
      showFeedback('error', error.message);
    } else {
      setStaff(prev => prev.map(s => s.id === id ? { ...s, role } : s));
      showFeedback('success', 'Role updated successfully');
    }
  }

  async function deleteStaff(id: string) {
    if (id === profile?.id) {
      showFeedback('error', 'You cannot delete your own account.');
      return;
    }
    const confirmDelete = window.confirm('Are you sure you want to remove this staff profile?');
    if (!confirmDelete) return;

    const { error } = await supabase.from('staff_profiles').delete().eq('id', id);
    if (error) {
      showFeedback('error', error.message);
    } else {
      setStaff(prev => prev.filter(s => s.id !== id));
      showFeedback('success', 'Staff account deleted');
    }
  }

  function handleSaveEmailConfig(e: React.FormEvent) {
    e.preventDefault();
    saveEmailConfig(emailForm);
    showFeedback('success', 'Email & Webmail SMTP settings saved successfully!');
  }

  async function handleSendTest() {
    if (!testEmail.trim()) {
      setTestResult({ success: false, msg: 'Please enter an email address to receive the test.' });
      return;
    }
    setSendingTest(true);
    setTestResult(null);
    saveEmailConfig(emailForm);

    const res = await sendEmail({
      toEmail: testEmail.trim(),
      toName: 'Test Recipient',
      subject: 'Test Email from Vigo Immigration',
      message: 'This is a test message confirming that your cPanel Webmail SMTP bridge via info@vigoimmigration.lk is working properly!',
      clientRegNo: 'TEST-001',
    });

    setSendingTest(false);
    if (res.success) {
      setTestResult({ success: true, msg: `Test email successfully sent to ${testEmail}!` });
    } else {
      setTestResult({ success: false, msg: `Delivery failed: ${res.error}` });
    }
  }

  const pendingStaff = staff.filter(s => s.status === 'pending');
  const activeStaff = staff.filter(s => s.status !== 'pending');

  return (
    <div className="p-5 sm:p-7 max-w-4xl mx-auto">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#071B36] text-[#F6C23E] flex items-center justify-center shadow-sm">
            <SettingsIcon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">System Settings</h1>
            <p className="text-slate-500 text-sm">Manage case categories, staff approvals, and webmail SMTP</p>
          </div>
        </div>

        {profile && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Your Role:</span>
            {isSuperAdmin ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold bg-amber-50 text-amber-800 px-3 py-1 rounded-full border border-amber-300/70">
                <ShieldCheck className="w-3.5 h-3.5 text-amber-600" /> Super Admin
              </span>
            ) : isAdminOrSuper ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold bg-sky-50 text-sky-800 px-3 py-1 rounded-full border border-sky-200">
                <UserCheck className="w-3.5 h-3.5" /> Admin
              </span>
            ) : (
              <span className="inline-flex items-center text-xs font-semibold bg-slate-100 text-slate-700 px-3 py-1 rounded-full">
                Consultant
              </span>
            )}
          </div>
        )}
      </div>

      {actionMsg && (
        <div className={`mb-6 p-4 rounded-2xl text-sm font-medium flex items-center gap-2 ${
          actionMsg.type === 'success'
            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            : 'bg-rose-50 text-rose-800 border border-rose-200'
        }`}>
          {actionMsg.type === 'success' ? <Check className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-rose-600" />}
          {actionMsg.text}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-card mb-6 overflow-x-auto">
        <button
          onClick={() => setActiveTab('categories')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
            activeTab === 'categories' ? 'bg-[#071B36] text-white shadow-sm' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          Case Categories ({categories.length})
        </button>

        <button
          onClick={() => setActiveTab('staff')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'staff' ? 'bg-[#071B36] text-white shadow-sm' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          Staff & Approvals ({staff.length})
          {pendingStaff.length > 0 && (
            <span className="bg-amber-500 text-[#071B36] text-[10px] font-bold px-1.5 py-0.5 rounded-full">
              {pendingStaff.length} pending
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('email')}
          className={`px-4 py-2 text-xs font-semibold rounded-xl transition-all flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'email' ? 'bg-[#071B36] text-white shadow-sm' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <Mail className={`w-3.5 h-3.5 ${activeTab === 'email' ? 'text-[#F6C23E]' : ''}`} /> Webmail SMTP
        </button>
      </div>

      {/* Categories */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="vigo-card p-5">
            <h2 className="font-display font-semibold text-slate-900 mb-4">Add Category</h2>
            <div className="flex gap-3">
              <input
                value={newCategory}
                onChange={e => setNewCategory(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addCategory()}
                placeholder="e.g. Asylum, Student Visa, Work Permit..."
                className="vigo-input flex-1"
              />
              <button
                onClick={addCategory}
                disabled={!newCategory.trim() || savingCat}
                className="vigo-btn-primary text-sm px-4 py-2.5"
              >
                <Plus className="w-4 h-4 text-[#F6C23E]" /> Add
              </button>
            </div>
          </div>

          <div className="vigo-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="font-semibold text-slate-800">Case Categories ({categories.length})</h2>
            </div>
            {loading ? (
              <div className="py-8 text-center text-slate-400 text-sm">Loading...</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {categories.map(cat => (
                  <div key={cat.id} className="flex items-center justify-between px-5 py-3.5">
                    <span className="text-sm font-medium text-slate-800">{cat.name}</span>
                    <button onClick={() => deleteCategory(cat.id)} className="text-slate-300 hover:text-red-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Email / Webmail SMTP Settings */}
      {activeTab === 'email' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveEmailConfig} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                  <Mail className="w-5 h-5 text-blue-600" /> Webmail SMTP & EmailJS Bridge Settings
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Connects this web app to your cPanel Webmail (<code className="text-blue-600 font-mono">info@vigoimmigration.lk</code>) via EmailJS.
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Sender Email Address
                </label>
                <input
                  type="email"
                  value={emailForm.senderEmail}
                  onChange={e => setEmailForm(prev => ({ ...prev, senderEmail: e.target.value }))}
                  required
                  placeholder="info@vigoimmigration.lk"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Sender Display Name
                </label>
                <input
                  type="text"
                  value={emailForm.senderName}
                  onChange={e => setEmailForm(prev => ({ ...prev, senderName: e.target.value }))}
                  required
                  placeholder="Vigo Immigration"
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800"
                />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 mb-4">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">EmailJS Bridge Credentials</h3>
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Service ID
                  </label>
                  <input
                    type="text"
                    value={emailForm.serviceId}
                    onChange={e => setEmailForm(prev => ({ ...prev, serviceId: e.target.value }))}
                    placeholder="e.g. service_xxxxxxx"
                    required
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-slate-800"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">From EmailJS &gt; Email Services</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Template ID
                  </label>
                  <input
                    type="text"
                    value={emailForm.templateId}
                    onChange={e => setEmailForm(prev => ({ ...prev, templateId: e.target.value }))}
                    placeholder="e.g. template_xxxxxxx"
                    required
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-slate-800"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">From EmailJS &gt; Email Templates</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Public Key
                  </label>
                  <input
                    type="text"
                    value={emailForm.publicKey}
                    onChange={e => setEmailForm(prev => ({ ...prev, publicKey: e.target.value }))}
                    placeholder="e.g. xxxxxxxxxxxxxxxx"
                    required
                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-slate-800"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">From EmailJS &gt; Account &gt; General</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="submit"
                className="vigo-btn-primary text-sm px-5 py-2.5"
              >
                Save Email Settings
              </button>
            </div>
          </form>

          {/* Test Email Section */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <h3 className="font-semibold text-slate-800 text-sm mb-1 flex items-center gap-2">
              <Send className="w-4 h-4 text-emerald-600" /> Send Test Email
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Send a real test email through your webmail connection to verify delivery.
            </p>

            {testResult && (
              <div className={`mb-4 p-3 rounded-lg text-xs font-medium ${
                testResult.success
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}>
                {testResult.msg}
              </div>
            )}

            <div className="flex gap-3">
              <input
                type="email"
                value={testEmail}
                onChange={e => setTestEmail(e.target.value)}
                placeholder="Enter your personal email (e.g. ashenperera550@gmail.com)"
                className="flex-1 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-slate-800"
              />
              <button
                type="button"
                onClick={handleSendTest}
                disabled={sendingTest || !testEmail.trim()}
                className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors"
              >
                {sendingTest ? <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin inline-block" /> : <Send className="w-3.5 h-3.5" />}
                {sendingTest ? 'Sending...' : 'Send Test'}
              </button>
            </div>
          </div>

          {/* Quick Setup Instructions */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6">
            <h3 className="font-semibold text-slate-900 text-sm mb-3 flex items-center gap-2">
              <Key className="w-4 h-4 text-blue-600" /> How to Set Up Your Free EmailJS Bridge (Takes 3 Minutes)
            </h3>
            <ol className="list-decimal list-inside space-y-2.5 text-xs text-slate-700 leading-relaxed">
              <li>
                Go to <a href="https://www.emailjs.com/" target="_blank" rel="noreferrer" className="text-blue-600 font-semibold underline inline-flex items-center gap-0.5">EmailJS.com <ExternalLink className="w-3 h-3" /></a> and create a free account.
              </li>
              <li>
                In the dashboard, navigate to <strong>Email Services</strong> &gt; click <strong>Add New Service</strong> &gt; select <strong>Custom SMTP</strong>.
                <div className="mt-1 ml-4 p-2.5 bg-white border border-slate-200 rounded-lg text-slate-600 space-y-1 font-mono text-[11px]">
                  <div>• SMTP Server: <strong className="text-slate-800">mail.vigoimmigration.lk</strong></div>
                  <div>• Port: <strong className="text-slate-800">465</strong> (SSL)</div>
                  <div>• Username: <strong className="text-slate-800">info@vigoimmigration.lk</strong></div>
                  <div>• Password: <span className="text-slate-400">(your webmail password)</span></div>
                </div>
                Copy the generated <strong>Service ID</strong>.
              </li>
              <li>
                Go to <strong>Email Templates</strong> &gt; click <strong>Create New Template</strong>:
                <div className="mt-1 ml-4 p-2.5 bg-white border border-slate-200 rounded-lg text-slate-600 space-y-1 font-mono text-[11px]">
                  <div>• To Email: <code className="text-blue-600">{'{{to_email}}'}</code></div>
                  <div>• Subject: <code className="text-blue-600">{'{{subject}}'}</code></div>
                  <div>• Content: <code className="text-blue-600">{'{{message}}'}</code></div>
                </div>
                Save and copy the <strong>Template ID</strong>.
              </li>
              <li>
                Go to <strong>Account</strong> &gt; <strong>General</strong> &gt; copy your <strong>Public Key</strong>.
              </li>
              <li>
                Paste your <strong>Service ID</strong>, <strong>Template ID</strong>, and <strong>Public Key</strong> into the fields above and click <strong>Save Email Settings</strong>.
              </li>
            </ol>
          </div>
        </div>
      )}

      {/* Staff & Approvals */}
      {activeTab === 'staff' && (
        <div className="space-y-6">
          {/* PENDING APPROVALS SECTION */}
          {pendingStaff.length > 0 && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 bg-amber-100/60 border-b border-amber-200 flex items-center justify-between">
                <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span>Pending Participant Approvals ({pendingStaff.length})</span>
                </div>
                <span className="text-xs text-amber-700 font-medium">Requires Super Admin approval</span>
              </div>

              <div className="divide-y divide-amber-200/60 bg-white">
                {pendingStaff.map(s => (
                  <div key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-sm">
                        {s.full_name ? s.full_name.charAt(0).toUpperCase() : 'U'}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 text-sm">{s.full_name}</p>
                        {s.email && <p className="text-xs text-slate-600 font-mono">{s.email}</p>}
                        <p className="text-xs text-slate-400">
                          Registered: {new Date(s.created_at).toLocaleDateString('en-IE', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <select
                        defaultValue={s.role || 'consultant'}
                        id={`role-select-${s.id}`}
                        className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 bg-slate-50 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        <option value="consultant">Consultant</option>
                        <option value="admin">Admin</option>
                        {isSuperAdmin && <option value="super_admin">Super Admin</option>}
                      </select>

                      <button
                        onClick={() => {
                          const el = document.getElementById(`role-select-${s.id}`) as HTMLSelectElement;
                          const chosenRole = (el?.value || 'consultant') as UserRole;
                          approveStaff(s.id, chosenRole);
                        }}
                        disabled={!isAdminOrSuper}
                        title={isAdminOrSuper ? 'Approve participant' : 'Only Super Admins or Admins can approve'}
                        className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors shadow-sm"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>

                      <button
                        onClick={() => rejectStaff(s.id)}
                        disabled={!isAdminOrSuper}
                        title={isAdminOrSuper ? 'Reject participant' : 'Only Super Admins or Admins can reject'}
                        className="flex items-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 disabled:opacity-50 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ACTIVE STAFF TABLE */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-slate-800">Staff Accounts ({activeStaff.length})</h2>
                <p className="text-xs text-slate-500 mt-0.5">Approved users who have access to the system</p>
              </div>
            </div>

            {loading ? (
              <div className="py-8 text-center text-slate-400 text-sm">Loading staff members...</div>
            ) : activeStaff.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-sm">No approved staff members yet.</div>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="px-5 py-3 text-left font-medium">Name</th>
                    <th className="px-5 py-3 text-left font-medium">Email</th>
                    <th className="px-5 py-3 text-left font-medium">Status</th>
                    <th className="px-5 py-3 text-left font-medium">Role</th>
                    <th className="px-5 py-3 text-left font-medium">Joined</th>
                    {isSuperAdmin && <th className="px-5 py-3 text-right font-medium">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeStaff.map(s => {
                    const isCurrentUser = s.id === profile?.id;
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                              s.role === 'super_admin' ? 'bg-purple-100 text-purple-700' :
                              s.role === 'admin' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'
                            }`}>
                              {s.full_name ? s.full_name.charAt(0).toUpperCase() : 'U'}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-slate-800">{s.full_name}</span>
                                {isCurrentUser && (
                                  <span className="text-[10px] bg-blue-100 text-blue-700 font-semibold px-2 py-0.5 rounded-full">
                                    You
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-3.5 text-slate-600 text-xs font-mono">
                          {s.email || '—'}
                        </td>

                        <td className="px-5 py-3.5">
                          {s.status === 'approved' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Approved
                            </span>
                          ) : s.status === 'rejected' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" /> Rejected
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Pending
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-3.5">
                          {isSuperAdmin ? (
                            <select
                              value={s.role || 'consultant'}
                              onChange={e => updateStaffRole(s.id, e.target.value as UserRole)}
                              disabled={isCurrentUser && staff.filter(x => x.role === 'super_admin').length <= 1}
                              className="border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-700 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 font-medium"
                            >
                              <option value="consultant">Consultant</option>
                              <option value="admin">Admin</option>
                              <option value="super_admin">Super Admin</option>
                            </select>
                          ) : (
                            <span className={`inline-flex items-center text-xs font-semibold px-2.5 py-1 rounded-md ${
                              s.role === 'super_admin' ? 'bg-purple-50 text-purple-700 border border-purple-200' :
                              s.role === 'admin' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                              'bg-slate-100 text-slate-700'
                            }`}>
                              {s.role === 'super_admin' ? 'Super Admin' : s.role === 'admin' ? 'Admin' : 'Consultant'}
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-3.5 text-slate-500 text-xs">
                          {new Date(s.created_at).toLocaleDateString('en-IE')}
                        </td>

                        {isSuperAdmin && (
                          <td className="px-5 py-3.5 text-right">
                            {!isCurrentUser && (
                              <button
                                onClick={() => deleteStaff(s.id)}
                                title="Remove staff account"
                                className="text-slate-400 hover:text-red-500 p-1 rounded transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
