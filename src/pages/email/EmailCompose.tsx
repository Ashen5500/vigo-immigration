import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { Client } from '../../lib/types';
import { sendEmail, isEmailConfigured, getEmailConfig } from '../../lib/email';
import { Send, Mail, X, ChevronDown, ChevronUp, AlertCircle, Settings, CheckCircle2 } from 'lucide-react';

export default function EmailCompose() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [showClientPicker, setShowClientPicker] = useState(false);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [logs, setLogs] = useState<any[]>([]);
  const [configured, setConfigured] = useState(true);

  const emailConfig = getEmailConfig();

  useEffect(() => {
    setConfigured(isEmailConfigured());

    supabase.from('clients').select('*, personal_details(first_name, last_name, email)').order('created_at', { ascending: false }).then(r => {
      const all = r.data ?? [];
      setClients(all);
      const preSelected = searchParams.get('clients');
      if (preSelected) {
        setSelectedClients(new Set(preSelected.split(',')));
      }
    });

    loadLogs();
  }, [searchParams]);

  function loadLogs() {
    supabase.from('email_logs').select('*, clients(personal_details(first_name, last_name))').order('sent_at', { ascending: false }).limit(20).then(r => setLogs(r.data ?? []));
  }

  function toggleClient(id: string) {
    setSelectedClients(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function insertVar(token: string) {
    setBody(prev => (prev ? `${prev}${token}` : token));
  }

  async function handleSend() {
    if (selectedClients.size === 0) { setError('Select at least one recipient.'); return; }
    if (!subject.trim()) { setError('Subject is required.'); return; }
    if (!body.trim()) { setError('Message body is required.'); return; }

    setSending(true);
    setError('');
    setSuccess('');

    const targets = clients.filter(c => selectedClients.has(c.id));
    let sentCount = 0;
    let failCount = 0;
    const errors: string[] = [];

    const logEntries = [];

    for (const c of targets) {
      const pd = (c as any).personal_details;
      const clientEmail = pd?.email?.trim();
      const clientName = pd ? `${pd.first_name} ${pd.last_name}` : c.reg_no;
      const personalizedSubject = subject
        .replace(/{{first_name}}/gi, pd?.first_name ?? '')
        .replace(/{{last_name}}/gi, pd?.last_name ?? '')
        .replace(/{{reg_no}}/gi, c.reg_no);

      const personalizedBody = body
        .replace(/{{first_name}}/gi, pd?.first_name ?? '')
        .replace(/{{last_name}}/gi, pd?.last_name ?? '')
        .replace(/{{reg_no}}/gi, c.reg_no);

      if (!clientEmail) {
        failCount++;
        errors.push(`${clientName} has no email address registered.`);
        logEntries.push({
          client_id: c.id,
          to_email: 'No email',
          subject: personalizedSubject,
          body: personalizedBody,
          status: 'failed',
          sent_by: user?.id,
        });
        continue;
      }

      // Deliver via EmailJS connected to cPanel SMTP
      const result = await sendEmail({
        toEmail: clientEmail,
        toName: clientName,
        subject: personalizedSubject,
        message: personalizedBody,
        clientRegNo: c.reg_no,
      });

      if (result.success) {
        sentCount++;
        logEntries.push({
          client_id: c.id,
          to_email: clientEmail,
          subject: personalizedSubject,
          body: personalizedBody,
          status: 'sent',
          sent_by: user?.id,
        });
      } else {
        failCount++;
        errors.push(`Failed for ${clientEmail}: ${result.error || 'Delivery failed'}`);
        logEntries.push({
          client_id: c.id,
          to_email: clientEmail,
          subject: personalizedSubject,
          body: personalizedBody,
          status: 'failed',
          sent_by: user?.id,
        });
      }
    }

    if (logEntries.length > 0) {
      await supabase.from('email_logs').insert(logEntries);
    }

    setSending(false);

    if (sentCount > 0 && failCount === 0) {
      setSuccess(`Successfully sent ${sentCount} email${sentCount > 1 ? 's' : ''} from ${emailConfig.senderEmail}!`);
      setSubject('');
      setBody('');
      setSelectedClients(new Set());
    } else if (sentCount > 0 && failCount > 0) {
      setSuccess(`Sent ${sentCount} email(s). ${failCount} failed.`);
      setError(errors.join(' | '));
    } else {
      setError(errors.join(' | ') || 'Failed to send emails. Please check your EmailJS / SMTP configuration.');
    }

    loadLogs();
  }

  const selectedList = clients.filter(c => selectedClients.has(c.id));

  return (
    <div className="p-5 sm:p-7 max-w-5xl mx-auto">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Client Email</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Send verified emails directly from <span className="font-mono text-slate-700 font-medium">{emailConfig.senderEmail || 'info@vigoimmigration.lk'}</span>
          </p>
        </div>
        <Link
          to="/settings?tab=email"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-[#071B36] bg-white border border-slate-200 px-3.5 py-2 rounded-xl shadow-card transition-colors"
        >
          <Settings className="w-3.5 h-3.5" /> Configure SMTP
        </Link>
      </div>

      {!configured && (
        <div className="mb-6 bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start justify-between gap-3 shadow-card">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-900 text-sm">cPanel Webmail Bridge Not Configured Yet</p>
              <p className="text-amber-800 text-xs mt-0.5">
                To send live emails from <strong>info@vigoimmigration.lk</strong> to your clients, connect your Webmail SMTP via EmailJS in Settings.
              </p>
            </div>
          </div>
          <Link
            to="/settings?tab=email"
            className="flex-shrink-0 vigo-btn-gold text-xs px-3.5 py-1.5"
          >
            Configure Now
          </Link>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Compose */}
        <div className="lg:col-span-2 space-y-4">
          <div className="vigo-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5 border-b border-slate-100 pb-3.5">
              <h2 className="font-display font-semibold text-slate-900">Compose Message</h2>
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                <span className="font-medium text-slate-500">From:</span>
                <span className="font-mono text-slate-800 font-medium">{emailConfig.senderEmail || 'info@vigoimmigration.lk'}</span>
                <span className="bg-emerald-50 text-emerald-700 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-emerald-200">
                  Webmail
                </span>
              </div>
            </div>

            {error && <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl px-4 py-3">{error}</div>}
            {success && (
              <div className="mb-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-xl px-4 py-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{success}</span>
              </div>
            )}

            {/* Recipients */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Recipients ({selectedList.length} selected)</label>
              <div className="border border-slate-200 rounded-xl p-3 min-h-[46px] bg-slate-50/40">
                {selectedList.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2.5">
                    {selectedList.map(c => {
                      const pd = (c as any).personal_details;
                      const name = pd ? `${pd.first_name} ${pd.last_name}` : c.reg_no;
                      return (
                        <span key={c.id} className="inline-flex items-center gap-1.5 bg-[#071B36] text-white text-xs font-medium px-2.5 py-1 rounded-full">
                          <span>{name}</span>
                          {pd?.email && <span className="text-amber-200/90 font-normal">({pd.email})</span>}
                          <button onClick={() => toggleClient(c.id)} className="hover:text-[#F6C23E]">
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
                <button
                  onClick={() => setShowClientPicker(v => !v)}
                  className="text-xs text-[#0E2E5C] hover:text-amber-700 flex items-center gap-1 font-semibold"
                >
                  {showClientPicker ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  {selectedClients.size === 0 ? 'Select client recipients...' : 'Add or remove recipients...'}
                </button>
                {showClientPicker && (
                  <div className="mt-2.5 max-h-48 overflow-y-auto border border-slate-200/80 rounded-xl divide-y divide-slate-100 bg-white">
                    {clients.map(c => {
                      const pd = (c as any).personal_details;
                      const name = pd ? `${pd.first_name} ${pd.last_name}` : 'Unknown';
                      return (
                        <label key={c.id} className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-slate-50 cursor-pointer">
                          <input type="checkbox" checked={selectedClients.has(c.id)} onChange={() => toggleClient(c.id)} className="rounded border-slate-300 text-[#0E2E5C] focus:ring-amber-500/30 w-4 h-4" />
                          <div>
                            <p className="text-sm font-semibold text-slate-800">{name}</p>
                            <p className="text-xs text-slate-500">{pd?.email ?? 'No email on file'} · <span className="font-mono">{c.reg_no}</span></p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Subject</label>
              <input
                className="vigo-input"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                placeholder="e.g. Update on your Visa Application ({{reg_no}})"
              />
            </div>

            <div className="mb-5">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-600">Message Body</label>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">Insert:</span>
                  {['{{first_name}}', '{{last_name}}', '{{reg_no}}'].map(tok => (
                    <button
                      key={tok}
                      type="button"
                      onClick={() => insertVar(tok)}
                      className="text-[11px] font-mono bg-slate-100 hover:bg-amber-50 hover:text-amber-800 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200/70 transition-colors"
                    >
                      {tok}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={8}
                className="vigo-input resize-none leading-relaxed"
                value={body}
                onChange={e => setBody(e.target.value)}
                placeholder="Dear {{first_name}},&#10;&#10;We are writing regarding your application..."
              />
            </div>

            <button
              onClick={handleSend}
              disabled={sending}
              className="vigo-btn-primary text-sm px-5 py-2.5"
            >
              {sending ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin inline-block" /> : <Send className="w-4 h-4 text-[#F6C23E]" />}
              {sending ? 'Sending...' : `Send to ${selectedClients.size} recipient${selectedClients.size !== 1 ? 's' : ''}`}
            </button>
          </div>
        </div>

        {/* Log */}
        <div className="vigo-card p-5">
          <h2 className="font-display font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#0E2E5C]" /> Recent Email History
          </h2>
          {logs.length === 0 && <p className="text-slate-400 text-sm text-center py-10">No emails sent yet.</p>}
          <div className="space-y-3">
            {logs.map(log => {
              const cpd = (log as any).clients?.personal_details;
              const cname = cpd ? `${cpd.first_name} ${cpd.last_name}` : log.to_email;
              return (
                <div key={log.id} className="border border-slate-200/70 rounded-xl p-3 hover:bg-slate-50/70 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-800 truncate" title={log.subject}>{log.subject}</p>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${
                      log.status === 'sent' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}>
                      {log.status === 'sent' ? 'Sent' : 'Failed'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 font-mono truncate">{log.to_email}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{cname} · {new Date(log.sent_at).toLocaleString('en-IE')}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
