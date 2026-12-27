import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

export type OtpPurpose = 'login' | 'register' | 'reset';

export interface OtpMailInput {
  to: string;
  code: string;
  expiresInSeconds: number;
  purpose: OtpPurpose;
  name?: string | null;
}

export interface SendResult {
  delivered: boolean;
  provider: 'smtp' | 'resend' | null;
  reason?: string;
}

const BRAND = '#6d28d9';

const HEADINGS: Record<OtpPurpose, { title: string; line: string }> = {
  login: { title: 'Your login code', line: 'Use this code to finish signing in to TOTALCARE.' },
  register: {
    title: 'Verify your email',
    line: 'Use this code to verify your email and create your TOTALCARE account.',
  },
  reset: { title: 'Your password reset code', line: 'Use this code to reset your TOTALCARE password.' },
};

@Injectable()
export class EmailService {
  private readonly log = new Logger('Email');

  /** True when at least one delivery provider is configured. */
  get configured(): boolean {
    return Boolean(
      (process.env.SMTP_HOST && process.env.SMTP_USER) || process.env.RESEND_API_KEY,
    );
  }

  private get fromAddress(): string {
    return (
      process.env.EMAIL_FROM ||
      process.env.RESEND_FROM ||
      'TOTALCARE <onboarding@resend.dev>'
    );
  }

  async sendOtp(input: OtpMailInput): Promise<SendResult> {
    const html = this.otpTemplate(input);
    const subject = `${input.code} is your TOTALCARE ${input.purpose === 'register' ? 'verification' : input.purpose === 'reset' ? 'reset' : 'login'} code`;

    // 1) SMTP (preferred when configured — real mail server credentials).
    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      try {
        const transport = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: process.env.SMTP_SECURE === 'true',
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
          connectionTimeout: 10_000,
          greetingTimeout: 10_000,
        });
        await transport.sendMail({
          from: this.fromAddress,
          to: input.to,
          subject,
          text: this.otpText(input),
          html,
        });
        this.log.log(`OTP email sent to ${input.to} via SMTP`);
        return { delivered: true, provider: 'smtp' };
      } catch (err) {
        this.log.error(`SMTP delivery failed: ${(err as Error).message}`);
        // Fall through to Resend if available.
      }
    }

    // 2) Resend API (already a project dependency).
    if (process.env.RESEND_API_KEY) {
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
            subject,
            text: this.otpText(input),
            html,
          }),
        });
        if (!res.ok) throw new Error(`Resend responded ${res.status}`);
        this.log.log(`OTP email sent to ${input.to} via Resend`);
        return { delivered: true, provider: 'resend' };
      } catch (err) {
        this.log.error(`Resend delivery failed: ${(err as Error).message}`);
        return {
          delivered: false,
          provider: 'resend',
          reason: (err as Error).message,
        };
      }
    }

    this.log.warn(
      `No email provider configured — OTP for ${input.to} was not delivered. Set SMTP_* or RESEND_API_KEY.`,
    );
    return { delivered: false, provider: null, reason: 'email-provider-not-configured' };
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
      '— TOTALCARE',
    ].join('\n');
  }

  private otpTemplate(input: OtpMailInput): string {
    const head = HEADINGS[input.purpose];
    const expiry = new Date(Date.now() + input.expiresInSeconds * 1000);
    const expiryText = expiry.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const digits = input.code
      .split('')
      .map(
        (d) =>
          `<td style="padding:0 6px;"><div style="width:52px;height:64px;line-height:64px;background:#f5f3ff;border:1.5px solid #ddd6fe;border-radius:12px;text-align:center;font:700 28px/64px 'Segoe UI',Arial,sans-serif;color:${BRAND};">${d}</div></td>`,
      )
      .join('');

    return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f4f7;font-family:'Segoe UI',Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f7;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e9e9ef;">
        <tr><td style="background:${BRAND};padding:24px 28px;">
          <div style="font:800 22px/1.2 'Segoe UI',Arial,sans-serif;color:#ffffff;letter-spacing:0.5px;">TOTALCARE</div>
          <div style="font:500 13px/1.4 'Segoe UI',Arial,sans-serif;color:#e9d5ff;margin-top:4px;">Every need. One place.</div>
        </td></tr>
        <tr><td style="padding:32px 28px 8px;">
          <div style="font:700 20px/1.35 'Segoe UI',Arial,sans-serif;color:#111827;">${head.title}</div>
          <div style="font:400 14px/1.6 'Segoe UI',Arial,sans-serif;color:#4b5563;margin-top:8px;">
            Hi${input.name ? ` ${this.escape(input.name)}` : ''}, ${head.line}
          </div>
        </td></tr>
        <tr><td align="center" style="padding:20px 12px 8px;">
          <table role="presentation" cellpadding="0" cellspacing="0"><tr>${digits}</tr></table>
        </td></tr>
        <tr><td align="center" style="padding:8px 28px 4px;">
          <div style="font:600 13px/1.5 'Segoe UI',Arial,sans-serif;color:#6b7280;">
            Valid for <strong style="color:${BRAND};">${input.expiresInSeconds} seconds</strong>
            &nbsp;·&nbsp; expires at ${expiryText}
          </div>
        </td></tr>
        <tr><td style="padding:20px 28px 28px;">
          <div style="font:400 12.5px/1.7 'Segoe UI',Arial,sans-serif;color:#9ca3af;border-top:1px solid #f0f0f4;padding-top:16px;">
            This code can only be used once and expires automatically after the time above.
            If you did not request it, ignore this email — your account stays safe.
          </div>
        </td></tr>
      </table>
      <div style="font:400 11px/1.6 'Segoe UI',Arial,sans-serif;color:#9ca3af;padding:16px 8px 0;text-align:center;">
        © ${new Date().getFullYear()} TOTALCARE · Universal service &amp; space ecosystem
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
