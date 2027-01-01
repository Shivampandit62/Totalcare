import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as nodemailer from 'nodemailer';

export type OtpPurpose = 'login' | 'register' | 'reset';

export interface OtpMailInput {
  to: string;
  code: string;
  expiresInSeconds: number;
  purpose: OtpPurpose;
  name?: string | null;
}

export interface LoginAlertInput {
  to: string;
  name?: string | null;
  method: 'password' | 'otp';
}

export interface BookingMailInput {
  bookingId: string;
  status: string;
  serviceTitle: string;
  slotStart: Date;
  slotEnd: Date;
  address: string;
  quotedTotal: number | string | null;
  notes?: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  providerName?: string | null;
  providerEmail?: string | null;
  note?: string | null;
}

export interface SendResult {
  delivered: boolean;
  provider: 'smtp' | 'resend' | 'ethereal' | null;
  reason?: string;
  previewUrl?: string;
}

const BRAND = '#801824';
const LOGO_CID = 'needspire-logo';

function resolveLogoPath(): string | null {
  const candidates = [
    path.resolve(__dirname, '../../assets/needspire-logo.jpg'),
    path.resolve(process.cwd(), 'assets/needspire-logo.jpg'),
    path.resolve(process.cwd(), 'apps/api/assets/needspire-logo.jpg'),
    path.resolve(process.cwd(), '../web/public/images/needspire-logo.jpg'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

const PLACEHOLDER_HOSTS = new Set(['smtp.example.com', 'example.com']);
const PLACEHOLDER_USERS = new Set(['apikey-or-user@example.com', 'user@example.com', '']);
const PLACEHOLDER_PASS = new Set(['your-smtp-password', '']);

const HEADINGS: Record<OtpPurpose, { title: string; line: string }> = {
  login: { title: 'Your login code', line: 'Use this code to finish signing in to NeedSpire.' },
  register: {
    title: 'Verify your email',
    line: 'Use this code to verify your email and create your NeedSpire account.',
  },
  reset: { title: 'Your password reset code', line: 'Use this code to reset your NeedSpire password.' },
};

const STATUS_META: Record<string, { label: string; headline: string; summary: string; color: string }> = {
  PENDING: {
    label: 'Pending Confirmation',
    headline: 'Booking request received',
    summary: 'Your booking request has been sent to your service professional. We will email you as soon as they confirm.',
    color: '#b45309',
  },
  CONFIRMED: {
    label: 'Confirmed',
    headline: 'Your booking is confirmed',
    summary: 'Great news! Your service professional has accepted your booking and will arrive during your scheduled slot.',
    color: '#15803d',
  },
  IN_PROGRESS: {
    label: 'In Progress',
    headline: 'Service is now in progress',
    summary: 'Your NeedSpire professional has started the job.',
    color: '#1d4ed8',
  },
  COMPLETED: {
    label: 'Completed',
    headline: 'Service completed',
    summary: 'Your booking is marked complete. Thank you for choosing NeedSpire — feel free to leave a rating from your dashboard!',
    color: '#15803d',
  },
  CANCELLED: {
    label: 'Cancelled',
    headline: 'Booking cancelled',
    summary: 'This booking has been cancelled. You can rebook another professional anytime on NeedSpire.',
    color: '#b91c1c',
  },
  REFUNDED: {
    label: 'Refunded',
    headline: 'Booking refunded',
    summary: 'Your refund for this booking has been processed.',
    color: '#6b7280',
  },
};

function formatIst(date: Date): string {
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function formatInr(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || amount === '') return 'To be confirmed';
  const n = Number(amount);
  if (!Number.isFinite(n)) return 'To be confirmed';
  return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

@Injectable()
export class EmailService {
  private readonly log = new Logger('Email');
  private smtpTransport: nodemailer.Transporter | null = null;
  private smtpCacheKey = '';
  private etherealTransport: nodemailer.Transporter | null = null;

  private get hasValidSmtp(): boolean {
    const host = (process.env.SMTP_HOST || '').trim().toLowerCase();
    const user = (process.env.SMTP_USER || '').trim().toLowerCase();
    const pass = (process.env.SMTP_PASS || '').trim();
    if (!host || !user || !pass) return false;
    if (PLACEHOLDER_HOSTS.has(host) || PLACEHOLDER_USERS.has(user) || PLACEHOLDER_PASS.has(pass)) {
      return false;
    }
    return true;
  }

  private get hasValidResend(): boolean {
    const key = (process.env.RESEND_API_KEY || '').trim();
    return Boolean(key && !key.includes('your_resend_key'));
  }

  /** True when at least one real delivery provider is configured. */
  get configured(): boolean {
    return this.hasValidSmtp || this.hasValidResend || process.env.ETHEREAL_TEST === 'true';
  }

  private get fromAddress(): string {
    const explicit = (process.env.EMAIL_FROM || '').trim();
    if (explicit && !explicit.includes('yourdomain.com')) return explicit;
    if (this.hasValidSmtp) {
      const user = (process.env.SMTP_USER || '').trim();
      if (user.includes('@')) return `NeedSpire <${user}>`;
    }
    const resendFrom = (process.env.RESEND_FROM || '').trim();
    if (resendFrom && !resendFrom.includes('on-reply@resend.dev')) return resendFrom;
    return 'NeedSpire <onboarding@resend.dev>';
  }

  private getSmtpTransport(): nodemailer.Transporter {
    const host = (process.env.SMTP_HOST || '').trim();
    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;
    const user = (process.env.SMTP_USER || '').trim();
    // Google App Passwords are often copied with spaces ("abcd efgh ijkl mnop") — strip spaces for Gmail.
    const rawPass = (process.env.SMTP_PASS || '').trim();
    const pass = host.toLowerCase().includes('gmail') ? rawPass.replace(/\s+/g, '') : rawPass;
    const cacheKey = `${host}:${port}:${secure}:${user}:${pass.length}`;

    if (!this.smtpTransport || this.smtpCacheKey !== cacheKey) {
      this.smtpTransport = nodemailer.createTransport({
        host,
        port,
        secure,
        auth: { user, pass },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
      });
      this.smtpCacheKey = cacheKey;
    }
    return this.smtpTransport;
  }

  private async getEtherealTransport(): Promise<nodemailer.Transporter> {
    if (!this.etherealTransport) {
      const acct = await nodemailer.createTestAccount();
      this.etherealTransport = nodemailer.createTransport({
        host: acct.smtp.host,
        port: acct.smtp.port,
        secure: acct.smtp.secure,
        auth: { user: acct.user, pass: acct.pass },
      });
      this.log.log(`Ethereal test inbox ready: ${acct.user}`);
    }
    return this.etherealTransport;
  }

  async sendMail(input: {
    to: string;
    subject: string;
    text: string;
    html: string;
    label?: string;
  }): Promise<SendResult> {
    const tag = input.label || 'Email';

    // 1) Free/real SMTP (e.g., Gmail App Password: smtp.gmail.com:587 — 500/day free to ANY email).
    if (this.hasValidSmtp) {
      try {
        const transport = this.getSmtpTransport();
        const logoPath = resolveLogoPath();
        await transport.sendMail({
          from: this.fromAddress,
          to: input.to,
          subject: input.subject,
          text: input.text,
          html: input.html,
          ...(logoPath
            ? {
                attachments: [
                  {
                    filename: 'needspire-logo.jpg',
                    path: logoPath,
                    cid: LOGO_CID,
                    contentDisposition: 'inline' as const,
                  },
                ],
              }
            : {}),
        });
        this.log.log(`${tag} sent to ${input.to} via SMTP (${process.env.SMTP_HOST})`);
        return { delivered: true, provider: 'smtp' };
      } catch (err) {
        this.log.error(`SMTP delivery failed for ${tag}: ${(err as Error).message}`);
      }
    }

    // 2) Resend API (free 3,000/month — requires verified domain to send to arbitrary recipients).
    if (this.hasValidResend) {
      try {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: this.fromAddress,
            to: [input.to],
            subject: input.subject,
            text: input.text,
            html: input.html,
          }),
        });
        if (!res.ok) {
          const body = await res.text().catch(() => '');
          throw new Error(`Resend responded ${res.status}: ${body.slice(0, 160)}`);
        }
        this.log.log(`${tag} sent to ${input.to} via Resend`);
        return { delivered: true, provider: 'resend' };
      } catch (err) {
        this.log.error(`Resend delivery failed for ${tag}: ${(err as Error).message}`);
        return { delivered: false, provider: 'resend', reason: (err as Error).message };
      }
    }

    // 3) Free zero-signup Ethereal test inbox (opt-in for dev testing only — does NOT reach real Gmail).
    if (process.env.ETHEREAL_TEST === 'true' && process.env.NODE_ENV !== 'production') {
      try {
        const transport = await this.getEtherealTransport();
        const logoPath = resolveLogoPath();
        const info = await transport.sendMail({
          from: 'NeedSpire <noreply@needspire.test>',
          to: input.to,
          subject: input.subject,
          text: input.text,
          html: input.html,
          ...(logoPath
            ? {
                attachments: [
                  {
                    filename: 'needspire-logo.jpg',
                    path: logoPath,
                    cid: LOGO_CID,
                    contentDisposition: 'inline' as const,
                  },
                ],
              }
            : {}),
        });
        const previewUrl = nodemailer.getTestMessageUrl(info) || undefined;
        this.log.log(`${tag} captured in Ethereal for ${input.to}: ${previewUrl ?? 'ok'}`);
        return { delivered: true, provider: 'ethereal', previewUrl };
      } catch (err) {
        this.log.error(`Ethereal delivery failed for ${tag}: ${(err as Error).message}`);
      }
    }

    this.log.warn(
      `No email provider configured — ${tag} for ${input.to} was not sent. Set Gmail SMTP_* or RESEND_API_KEY in apps/api/.env.`,
    );
    return { delivered: false, provider: null, reason: 'email-provider-not-configured' };
  }

  async sendOtp(input: OtpMailInput): Promise<SendResult> {
    const html = this.otpTemplate(input);
    const subject = `${input.code} is your NeedSpire ${input.purpose === 'register' ? 'verification' : input.purpose === 'reset' ? 'reset' : 'login'} code`;
    return this.sendMail({
      to: input.to,
      subject,
      text: this.otpText(input),
      html,
      label: `OTP (${input.purpose})`,
    });
  }

  async sendLoginAlert(input: LoginAlertInput): Promise<SendResult> {
    const when = formatIst(new Date());
    const methodLabel = input.method === 'otp' ? 'Email OTP' : 'Email & Password';
    const subject = 'New sign-in to your NeedSpire account';
    const text = [
      `Hi${input.name ? ` ${input.name}` : ''},`,
      '',
      'Your NeedSpire account was just signed into.',
      `Method: ${methodLabel}`,
      `Time: ${when} (IST)`,
      '',
      'If this was you, no action is needed. If not, please reset your password right away.',
      '— NeedSpire',
    ].join('\n');
    const html = this.shell({
      title: 'New sign-in detected',
      bodyHtml: `
        <p style="margin:0 0 12px;font:400 14px/1.6 'Segoe UI',Arial,sans-serif;color:#4b5563;">
          Hi${input.name ? ` ${this.escape(input.name)}` : ''}, your NeedSpire account was just signed into.
        </p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fdf2f4;border:1px solid #f2d5d9;border-radius:12px;margin:16px 0;">
          <tr><td style="padding:14px 18px;font:500 13.5px/1.7 'Segoe UI',Arial,sans-serif;color:#374151;">
            <div><strong>Method:</strong> ${methodLabel}</div>
            <div><strong>Time:</strong> ${this.escape(when)} (IST)</div>
          </td></tr>
        </table>
        <p style="margin:12px 0 0;font:400 12.5px/1.6 'Segoe UI',Arial,sans-serif;color:#6b7280;">
          If this was you, you can safely ignore this email. If not, please reset your password immediately.
        </p>
      `,
    });
    return this.sendMail({
      to: input.to,
      subject,
      text,
      html,
      label: 'Login alert',
    });
  }

  async sendBookingCustomerEmail(input: BookingMailInput): Promise<SendResult> {
    const meta = STATUS_META[input.status] ?? {
      label: input.status,
      headline: `Booking update: ${input.status}`,
      summary: `Your booking for "${input.serviceTitle}" is now ${input.status}.`,
      color: BRAND,
    };
    const shortId = input.bookingId.slice(-8).toUpperCase();
    const slotText = `${formatIst(input.slotStart)} – ${input.slotEnd.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })}`;
    const totalText = formatInr(input.quotedTotal);
    const subject = `${meta.headline} — ${input.serviceTitle} (#${shortId})`;
    const text = [
      `Hi ${input.customerName},`,
      '',
      meta.summary,
      '',
      `Booking Ref: #${shortId}`,
      `Status: ${meta.label}`,
      `Service: ${input.serviceTitle}`,
      input.providerName ? `Professional: ${input.providerName}` : '',
      `Schedule: ${slotText} (IST)`,
      `Address: ${input.address}`,
      `Total: ${totalText}`,
      input.note ? `Note: ${input.note}` : '',
      '',
      'Track this booking anytime from your NeedSpire dashboard.',
      '— NeedSpire',
    ]
      .filter(Boolean)
      .join('\n');

    const html = this.shell({
      title: meta.headline,
      bodyHtml: `
        <div style="display:inline-block;padding:4px 10px;border-radius:999px;background:#f3f4f6;color:${meta.color};font:700 11px/1.2 'Segoe UI',Arial,sans-serif;text-transform:uppercase;letter-spacing:0.6px;margin-bottom:12px;">
          ${this.escape(meta.label)}
        </div>
        <p style="margin:0 0 14px;font:400 14px/1.6 'Segoe UI',Arial,sans-serif;color:#4b5563;">
          Hi ${this.escape(input.customerName)}, ${this.escape(meta.summary)}
        </p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:12px;">
          <tr><td style="padding:16px 18px;font:400 13.5px/1.8 'Segoe UI',Arial,sans-serif;color:#374151;">
            <div><strong>Booking Ref:</strong> #${this.escape(shortId)}</div>
            <div><strong>Service:</strong> ${this.escape(input.serviceTitle)}</div>
            ${input.providerName ? `<div><strong>Professional:</strong> ${this.escape(input.providerName)}</div>` : ''}
            <div><strong>Schedule:</strong> ${this.escape(slotText)} (IST)</div>
            <div><strong>Address:</strong> ${this.escape(input.address)}</div>
            <div><strong>Estimated Total:</strong> <strong style="color:${BRAND};">${this.escape(totalText)}</strong></div>
            ${input.note ? `<div><strong>Update Note:</strong> ${this.escape(input.note)}</div>` : ''}
          </td></tr>
        </table>
      `,
    });

    return this.sendMail({
      to: input.customerEmail,
      subject,
      text,
      html,
      label: `Booking (${input.status}) customer`,
    });
  }

  async sendBookingProviderEmail(input: BookingMailInput): Promise<SendResult> {
    if (!input.providerEmail) {
      return { delivered: false, provider: null, reason: 'no-provider-email' };
    }
    const shortId = input.bookingId.slice(-8).toUpperCase();
    const isCancel = input.status === 'CANCELLED';
    const slotText = `${formatIst(input.slotStart)} – ${input.slotEnd.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })}`;
    const totalText = formatInr(input.quotedTotal);
    const subject = isCancel
      ? `Booking cancelled: ${input.serviceTitle} (#${shortId})`
      : `New booking request: ${input.serviceTitle} (#${shortId})`;
    const text = [
      `Hi ${input.providerName || 'Partner'},`,
      '',
      isCancel
        ? `${input.customerName} cancelled booking #${shortId} for "${input.serviceTitle}".`
        : `You have a new booking request for "${input.serviceTitle}". Open your NeedSpire Provider Studio to accept or decline.`,
      '',
      `Booking Ref: #${shortId}`,
      `Customer: ${input.customerName}${input.customerPhone ? ` (${input.customerPhone})` : ''}`,
      `Schedule: ${slotText} (IST)`,
      `Address: ${input.address}`,
      `Amount: ${totalText}`,
      input.notes ? `Customer Note: ${input.notes}` : '',
      '',
      '— NeedSpire Provider Studio',
    ]
      .filter(Boolean)
      .join('\n');

    const html = this.shell({
      title: isCancel ? 'Booking cancelled' : 'New booking request',
      bodyHtml: `
        <p style="margin:0 0 14px;font:400 14px/1.6 'Segoe UI',Arial,sans-serif;color:#4b5563;">
          Hi ${this.escape(input.providerName || 'Partner')},
          ${
            isCancel
              ? `booking #${this.escape(shortId)} for <strong>${this.escape(input.serviceTitle)}</strong> has been cancelled.`
              : `you received a new booking request for <strong>${this.escape(input.serviceTitle)}</strong>. Log in to your Provider Studio to accept or reject it.`
          }
        </p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fdf2f4;border:1px solid #f2d5d9;border-radius:12px;">
          <tr><td style="padding:16px 18px;font:400 13.5px/1.8 'Segoe UI',Arial,sans-serif;color:#374151;">
            <div><strong>Booking Ref:</strong> #${this.escape(shortId)}</div>
            <div><strong>Customer:</strong> ${this.escape(input.customerName)}${input.customerPhone ? ` · ${this.escape(input.customerPhone)}` : ''}</div>
            <div><strong>Schedule:</strong> ${this.escape(slotText)} (IST)</div>
            <div><strong>Address:</strong> ${this.escape(input.address)}</div>
            <div><strong>Amount:</strong> <strong style="color:${BRAND};">${this.escape(totalText)}</strong></div>
            ${input.notes ? `<div><strong>Customer Note:</strong> ${this.escape(input.notes)}</div>` : ''}
          </td></tr>
        </table>
      `,
    });

    return this.sendMail({
      to: input.providerEmail,
      subject,
      text,
      html,
      label: `Booking (${input.status}) provider`,
    });
  }

  private otpText(input: OtpMailInput): string {
    const head = HEADINGS[input.purpose];
    const minutes = Math.round(input.expiresInSeconds / 60);
    return [
      head.title,
      '',
      head.line,
      '',
      `Code: ${input.code}`,
      `Valid for ${input.expiresInSeconds} seconds (${minutes} minute${minutes === 1 ? '' : 's'}).`,
      '',
      'If you did not request this code you can safely ignore this email.',
      '— NeedSpire',
    ].join('\n');
  }

  private otpTemplate(input: OtpMailInput): string {
    const head = HEADINGS[input.purpose];
    const expiry = new Date(Date.now() + input.expiresInSeconds * 1000);
    const expiryText = expiry.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const digits = input.code
      .split('')
      .map(
        (d) =>
          `<td style="padding:0 6px;"><div style="width:48px;height:60px;line-height:60px;background:#fdf2f4;border:1.5px solid #f2d5d9;border-radius:12px;text-align:center;font:700 26px/60px 'Segoe UI',Arial,sans-serif;color:${BRAND};">${d}</div></td>`,
      )
      .join('');

    return this.shell({
      title: head.title,
      bodyHtml: `
        <p style="margin:0 0 12px;font:400 14px/1.6 'Segoe UI',Arial,sans-serif;color:#4b5563;">
          Hi${input.name ? ` ${this.escape(input.name)}` : ''}, ${head.line}
        </p>
        <div style="text-align:center;padding:14px 0 8px;">
          <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr>${digits}</tr></table>
        </div>
        <div style="text-align:center;padding:8px 0 4px;font:600 13px/1.5 'Segoe UI',Arial,sans-serif;color:#6b7280;">
          Valid for <strong style="color:${BRAND};">${input.expiresInSeconds} seconds</strong>
          &nbsp;·&nbsp; expires at ${expiryText} IST
        </div>
        <div style="font:400 12.5px/1.7 'Segoe UI',Arial,sans-serif;color:#9ca3af;border-top:1px solid #f0f0f4;padding-top:14px;margin-top:18px;">
          This code can only be used once and expires automatically.
          If you did not request it, ignore this email — your account stays safe.
        </div>
      `,
    });
  }

  private shell(input: { title: string; bodyHtml: string }): string {
    const hasLogo = Boolean(resolveLogoPath());
    return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f4f7;font-family:'Segoe UI',Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f7;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e9e9ef;">
        <tr><td style="background:${BRAND};padding:20px 26px;">
          <table role="presentation" cellpadding="0" cellspacing="0">
            <tr>
              ${
                hasLogo
                  ? `<td style="padding-right:14px;vertical-align:middle;"><img src="cid:${LOGO_CID}" alt="NeedSpire" width="48" height="48" style="display:block;width:48px;height:48px;border-radius:12px;border:1.5px solid rgba(255,255,255,0.28);object-fit:cover;" /></td>`
                  : ''
              }
              <td style="vertical-align:middle;">
                <div style="font:800 22px/1.2 'Segoe UI',Arial,sans-serif;color:#ffffff;letter-spacing:0.4px;">NeedSpire</div>
                <div style="font:500 13px/1.4 'Segoe UI',Arial,sans-serif;color:#f2d5d9;margin-top:3px;">Every need. One place.</div>
              </td>
            </tr>
          </table>
        </td></tr>
        <tr><td style="padding:28px;">
          <div style="font:700 20px/1.35 'Segoe UI',Arial,sans-serif;color:#111827;margin-bottom:10px;">${this.escape(input.title)}</div>
          ${input.bodyHtml}
        </td></tr>
      </table>
      <div style="font:400 11px/1.6 'Segoe UI',Arial,sans-serif;color:#9ca3af;padding:14px 8px 0;text-align:center;">
        © ${new Date().getFullYear()} NeedSpire · Every need. One place.
      </div>
    </td></tr>
  </table>
</body>
</html>`;
  }

  private escape(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
