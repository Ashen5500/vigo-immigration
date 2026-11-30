import emailjs from '@emailjs/browser';

export interface EmailConfig {
  serviceId: string;
  templateId: string;
  publicKey: string;
  senderEmail: string;
  senderName: string;
}

const STORAGE_KEY = 'vigo_email_config';

export function getEmailConfig(): EmailConfig {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // ignore
    }
  }

  return {
    serviceId: import.meta.env.VITE_EMAILJS_SERVICE_ID || '',
    templateId: import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '',
    publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '',
    senderEmail: import.meta.env.VITE_SENDER_EMAIL || 'info@vigoimmigration.lk',
    senderName: import.meta.env.VITE_SENDER_NAME || 'Vigo Immigration',
  };
}

export function saveEmailConfig(config: EmailConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function isEmailConfigured(): boolean {
  const cfg = getEmailConfig();
  return Boolean(cfg.serviceId && cfg.templateId && cfg.publicKey);
}

export async function sendEmail({
  toEmail,
  toName,
  subject,
  message,
  clientRegNo,
}: {
  toEmail: string;
  toName: string;
  subject: string;
  message: string;
  clientRegNo?: string;
}): Promise<{ success: boolean; error?: string }> {
  const cfg = getEmailConfig();

  if (!cfg.serviceId || !cfg.templateId || !cfg.publicKey) {
    return {
      success: false,
      error: 'EmailJS is not configured yet. Please configure your Service ID, Template ID, and Public Key in Settings.',
    };
  }

  try {
    const templateParams = {
      to_email: toEmail,
      to_name: toName,
      subject: subject,
      message: message,
      reg_no: clientRegNo || '',
      from_name: cfg.senderName,
      from_email: cfg.senderEmail,
      reply_to: cfg.senderEmail,
    };

    const response = await emailjs.send(
      cfg.serviceId,
      cfg.templateId,
      templateParams,
      cfg.publicKey
    );

    if (response.status === 200) {
      return { success: true };
    }
    return { success: false, error: `Email delivery returned status ${response.status}` };
  } catch (err: any) {
    return {
      success: false,
      error: err?.text || err?.message || 'Failed to send email via EmailJS.',
    };
  }
}
