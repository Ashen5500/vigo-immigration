import { ClientStatus, InvoiceStatus } from './types';

export const STATUS_COLORS: Record<ClientStatus, string> = {
  'New': 'bg-sky-50 text-sky-700 border border-sky-200/80',
  'In Progress': 'bg-amber-50 text-amber-700 border border-amber-200/80',
  'Pending Documents': 'bg-orange-50 text-orange-700 border border-orange-200/80',
  'Submitted': 'bg-indigo-50 text-indigo-700 border border-indigo-200/80',
  'Approved': 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
  'Rejected': 'bg-rose-50 text-rose-700 border border-rose-200/80',
  'Closed': 'bg-slate-100 text-slate-600 border border-slate-200/80',
};

export const INVOICE_STATUS_COLORS: Record<InvoiceStatus, string> = {
  'Draft': 'bg-slate-100 text-slate-600 border border-slate-200/80',
  'Sent': 'bg-sky-50 text-sky-700 border border-sky-200/80',
  'Paid': 'bg-emerald-50 text-emerald-700 border border-emerald-200/80',
  'Overdue': 'bg-rose-50 text-rose-700 border border-rose-200/80',
  'Cancelled': 'bg-slate-100 text-slate-400 border border-slate-200/60',
};

export const CLIENT_STATUSES: ClientStatus[] = [
  'New', 'In Progress', 'Pending Documents', 'Submitted', 'Approved', 'Rejected', 'Closed',
];

export const INVOICE_STATUSES: InvoiceStatus[] = [
  'Draft', 'Sent', 'Paid', 'Overdue', 'Cancelled',
];

export const DOCUMENT_TYPES = [
  'CV', 'Passport Scan', 'Work Permit', 'Visa Copy', 'Proof of Address',
  'Employment Contract', 'Bank Statement', 'Photo', 'Other',
];

export function formatDate(date?: string | null): string {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-IE', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'LKR' }).format(amount);
}

export function daysUntil(date?: string | null): number | null {
  if (!date) return null;
  const diff = new Date(date).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function calculateAge(iso?: string | null): string {
  if (!iso) return '';
  const dob = new Date(iso);
  if (isNaN(dob.getTime())) return '';
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) age--;
  return age >= 0 ? String(age) : '';
}
