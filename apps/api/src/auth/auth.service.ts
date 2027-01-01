import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { randomInt, randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { EmailService, type OtpPurpose } from '../email/email.service';

export interface JwtPayload {
  sub: string;
  email: string;
  roles: string[];
}

/** OTP validity — exactly 60 seconds from successful generation (server clock). */
export const OTP_TTL_SECONDS = 60;
const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_REQUESTS = 5;
const OTP_WINDOW_MS = 10 * 60 * 1000;

type OtpRecord = {
  code: string;
  purpose: OtpPurpose;
  expiresAt: string;
  issuedAt: string;
  attempts: number;
  requestWindowStart: string;
  requestCount: number;
  pending?: {
    name: string;
    passwordHash: string;
    phone?: string | null;
    accountType?: 'CUSTOMER' | 'PROVIDER';
    categoryIds?: string[];
    yearsExp?: number | null;
    city?: string | null;
    address?: string | null;
  };
};

export interface OtpRequestResult {
  ok: true;
  message: string;
  expiresInSeconds: number;
  expiresAt: string;
  /** Only present in non-production when no email provider is configured. */
  devCode?: string;
  delivery: 'sent' | 'dev';
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    name: string;
    phone: string | null;
    avatarUrl: string | null;
    roles: string[];
    organizationId: string | null;
  };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly email: EmailService,
  ) {}

  private publicUser(user: {
    id: string;
    email: string;
    name: string;
    phone: string | null;
    avatarUrl: string | null;
    organizationId: string | null;
    roles: { role: { name: string } }[];
  }) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      organizationId: user.organizationId,
      roles: user.roles.map((r) => r.role.name),
    };
  }

  private async issueTokens(user: {
    id: string;
    email: string;
    roles: { role: { name: string } }[];
  }): Promise<{ accessToken: string; refreshToken: string }> {
    const roles = user.roles.map((r) => r.role.name);
    const payload: JwtPayload = { sub: user.id, email: user.email, roles };
    const accessToken = await this.jwt.signAsync(payload);
    // `jti` guarantees uniqueness — JWTs issued in the same second would
    // otherwise be byte-identical and violate Session_refreshToken_key.
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, type: 'refresh', jti: randomUUID() },
      { expiresIn: '7d' },
    );
    await this.prisma.session.create({
      data: {
        userId: user.id,
        refreshToken,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    return { accessToken, refreshToken };
  }

  async register(input: {
    email: string;
    password: string;
    name: string;
    phone?: string;
    organizationName?: string;
    accountType?: 'CUSTOMER' | 'PROVIDER';
    categoryIds?: string[];
    yearsExp?: number;
    city?: string;
    address?: string;
  }): Promise<AuthResult> {
    const email = input.email.toLowerCase().trim();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException('An account with this email already exists');

    if (!input.password || input.password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters');
    }

    const isProvider = input.accountType === 'PROVIDER';
    const cleanCategoryIds = Array.isArray(input.categoryIds)
      ? [...new Set(input.categoryIds.map((id) => id.trim()).filter(Boolean))]
      : [];
    if (isProvider && cleanCategoryIds.length === 0) {
      throw new BadRequestException('Please select at least one service category.');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);

    let organizationId: string | null = null;
    if (input.organizationName?.trim()) {
      const slug = this.slugify(input.organizationName);
      const org = await this.prisma.organization.create({
        data: { name: input.organizationName.trim(), slug },
      });
      organizationId = org.id;
    }

    const roleName = isProvider ? 'PROVIDER' : 'CUSTOMER';
    const targetRole = await this.prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: {
        name: roleName,
        description: isProvider ? 'Service or space provider' : 'Default customer role',
      },
    });

    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        name: input.name.trim(),
        phone: input.phone?.trim() || null,
        organizationId,
        roles: { create: [{ roleId: targetRole.id }] },
        ...(isProvider
          ? {
              providerProfile: {
                create: {
                  displayName: input.name.trim(),
                  categoryIds: cleanCategoryIds,
                  yearsExp: input.yearsExp ?? 1,
                  city: input.city?.trim() || 'Mumbai',
                  address: input.address?.trim() || input.city?.trim() || 'Mumbai',
                  lat: 19.1197,
                  lng: 72.8464,
                  headline: 'NeedSpire Service Professional',
                },
              },
            }
          : {}),
      },
      include: { roles: { include: { role: true } } },
    });

    const tokens = await this.issueTokens(user);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return { ...tokens, user: this.publicUser(user) };
  }

  async login(input: { email: string; password: string }): Promise<AuthResult> {
    const email = input.email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { roles: { include: { role: true } } },
    });
    if (!user || !user.isActive) throw new UnauthorizedException('Invalid email or password');

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid email or password');

    const tokens = await this.issueTokens(user);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Fire-and-forget login alert email (never delays or fails sign-in).
    void this.email.sendLoginAlert({ to: user.email, name: user.name, method: 'password' });

    return { ...tokens, user: this.publicUser(user) };
  }

  async refresh(refreshToken: string): Promise<AuthResult> {
    let payload: { sub: string; type?: string };
    try {
      payload = await this.jwt.verifyAsync(refreshToken);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (payload.type !== 'refresh') throw new UnauthorizedException('Invalid refresh token');

    const session = await this.prisma.session.findUnique({
      where: { refreshToken },
    });
    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      throw new UnauthorizedException('Session expired');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: { roles: { include: { role: true } } },
    });
    if (!user || !user.isActive) throw new UnauthorizedException('User not found');

    await this.prisma.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });

    const tokens = await this.issueTokens(user);
    return { ...tokens, user: this.publicUser(user) };
  }

  async logout(refreshToken: string): Promise<{ ok: true }> {
    await this.prisma.session.updateMany({
      where: { refreshToken, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { ok: true };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { roles: { include: { role: true } } },
    });
    if (!user) throw new UnauthorizedException();
    return this.publicUser(user);
  }

  private resetKey(email: string): string {
    return `pwdreset:${email}`;
  }

  /**
   * Creates a short-lived numeric reset code for the account and emails it
   * via the configured provider (SMTP / Resend / Ethereal). Falls back to
   * returning `devCode` in non-production only when email delivery is not configured.
   */
  async forgotPassword(input: { email: string }): Promise<{
    ok: true;
    message: string;
    devCode?: string;
    delivery?: 'sent' | 'dev';
    expiresInSeconds: number;
  }> {
    const email = input.email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({ where: { email } });

    // Same response whether or not the account exists (no email enumeration).
    const generic = {
      ok: true as const,
      message:
        'If an account exists for this email, a reset code has been sent. It expires in 10 minutes.',
      expiresInSeconds: 600,
    };

    if (!user || !user.isActive) return generic;

    const code = String(randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await this.prisma.setting.upsert({
      where: { key: this.resetKey(email) },
      update: { value: { code, expiresAt: expiresAt.toISOString(), attempts: 0 } },
      create: {
        key: this.resetKey(email),
        group: 'auth',
        value: { code, expiresAt: expiresAt.toISOString(), attempts: 0 },
      },
    });

    const sent = await this.email.sendOtp({
      to: email,
      code,
      expiresInSeconds: 600,
      purpose: 'reset',
      name: user.name,
    });

    const isProd = process.env.NODE_ENV === 'production';
    return {
      ...generic,
      delivery: sent.delivered ? 'sent' : 'dev',
      ...(sent.delivered || isProd ? {} : { devCode: code }),
    };
  }

  async resetPassword(input: {
    email: string;
    code: string;
    password: string;
  }): Promise<{ ok: true; message: string }> {
    const email = input.email.toLowerCase().trim();

    if (!input.password || input.password.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters');
    }

    const record = await this.prisma.setting.findUnique({
      where: { key: this.resetKey(email) },
    });
    if (!record) throw new BadRequestException('No reset code requested for this email');

    const value = (record.value ?? {}) as {
      code?: string;
      expiresAt?: string;
      attempts?: number;
    };

    if (!value.expiresAt || new Date(value.expiresAt) < new Date()) {
      await this.prisma.setting.deleteMany({ where: { key: this.resetKey(email) } });
      throw new BadRequestException('Reset code expired — request a new one');
    }

    const attempts = Number(value.attempts ?? 0);
    if (attempts >= 5) {
      await this.prisma.setting.deleteMany({ where: { key: this.resetKey(email) } });
      throw new BadRequestException('Too many attempts — request a new code');
    }

    if (value.code !== String(input.code).trim()) {
      await this.prisma.setting.update({
        where: { key: this.resetKey(email) },
        data: { value: { ...value, attempts: attempts + 1 } },
      });
      throw new BadRequestException('Incorrect reset code');
    }

    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) throw new BadRequestException('Account not found');

    const passwordHash = await bcrypt.hash(input.password, 10);

    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
      // Password changed → invalidate every existing session for this user.
      this.prisma.session.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      this.prisma.setting.deleteMany({ where: { key: this.resetKey(email) } }),
    ]);

    return { ok: true, message: 'Password updated — you can log in now.' };
  }

  private slugify(value: string): string {
    return (
      value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'org'
    );
  }

  // ---------------------------------------------------------------------
  // OTP (email verification codes) — server clock is authoritative
  // ---------------------------------------------------------------------

  private otpKey(email: string): string {
    return `otp:${email}`;
  }

  private readOtp(raw: unknown): OtpRecord | null {
    if (!raw || typeof raw !== 'object') return null;
    const v = raw as Partial<OtpRecord>;
    if (!v.code || !v.expiresAt) return null;
    return {
      code: String(v.code),
      purpose: (v.purpose as OtpPurpose) ?? 'login',
      expiresAt: String(v.expiresAt),
      issuedAt: String(v.issuedAt ?? v.expiresAt),
      attempts: Number(v.attempts ?? 0),
      requestWindowStart: String(v.requestWindowStart ?? v.issuedAt ?? ''),
      requestCount: Number(v.requestCount ?? 0),
      ...(v.pending ? { pending: v.pending } : {}),
    };
  }

  /**
   * Generates a unique 6-digit OTP with a 60-second server-side expiry and
   * emails it to the address. While an OTP is still valid, re-requests for the
   * same purpose are rejected so Resend stays disabled during the countdown.
   */
  async requestOtp(input: {
    email: string;
    purpose: OtpPurpose;
    name?: string;
    password?: string;
    phone?: string;
    accountType?: 'CUSTOMER' | 'PROVIDER';
    categoryIds?: string[];
    yearsExp?: number;
    city?: string;
    address?: string;
  }): Promise<OtpRequestResult> {
    const email = input.email.toLowerCase().trim();
    const purpose = input.purpose;
    const now = Date.now();

    const existing = this.readOtp(
      (await this.prisma.setting.findUnique({ where: { key: this.otpKey(email) } }))?.value,
    );

    let nextWindowStart = new Date(now).toISOString();
    let nextRequestCount = 1;

    if (existing && existing.purpose === purpose) {
      const remainingMs = new Date(existing.expiresAt).getTime() - now;
      if (remainingMs > 0) {
        const remaining = Math.ceil(remainingMs / 1000);
        throw new BadRequestException({
          code: 'OTP_ACTIVE',
          message: `OTP already sent. Wait ${remaining}s for it to expire before requesting a new one.`,
          resendInSeconds: remaining,
        });
      }

      // Rolling window: max N OTP requests per email per 10 minutes.
      const windowStart = existing.requestWindowStart
        ? new Date(existing.requestWindowStart).getTime()
        : 0;
      const inWindow = windowStart && now - windowStart < OTP_WINDOW_MS;
      const requestCount = inWindow ? existing.requestCount : 0;
      if (requestCount >= OTP_MAX_REQUESTS) {
        throw new BadRequestException({
          code: 'OTP_RATE_LIMIT',
          message: 'Too many OTP requests. Please wait a few minutes and try again.',
        });
      }
      nextWindowStart = inWindow
        ? new Date(windowStart).toISOString()
        : new Date(now).toISOString();
      nextRequestCount = requestCount + 1;
    } else if (existing) {
      // Different purpose (login <-> register) → invalidate the previous code.
      await this.prisma.setting.deleteMany({ where: { key: this.otpKey(email) } });
    }

    if (purpose === 'login') {
      const user = await this.prisma.user.findUnique({ where: { email } });
      if (!user || !user.isActive) {
        throw new BadRequestException('No account found for this email. Please register first.');
      }
    }

    if (purpose === 'register') {
      const user = await this.prisma.user.findUnique({ where: { email } });
      if (user) throw new ConflictException('An account with this email already exists');
      if (!input.password || input.password.length < 8) {
        throw new BadRequestException('Password must be at least 8 characters');
      }
      if (!input.name || input.name.trim().length < 2) {
        throw new BadRequestException('Please provide your full name');
      }
      if (
        input.accountType === 'PROVIDER' &&
        (!Array.isArray(input.categoryIds) || input.categoryIds.filter(Boolean).length === 0)
      ) {
        throw new BadRequestException('Please select at least one service category.');
      }
    }

    const code = String(randomInt(100000, 1000000));
    const expiresAt = new Date(now + OTP_TTL_SECONDS * 1000);

    const record: OtpRecord = {
      code,
      purpose,
      expiresAt: expiresAt.toISOString(),
      issuedAt: new Date(now).toISOString(),
      attempts: 0,
      requestWindowStart: nextWindowStart,
      requestCount: nextRequestCount,
      ...(purpose === 'register'
        ? {
            pending: {
              name: input.name!.trim(),
              passwordHash: await bcrypt.hash(input.password!, 10),
              phone: input.phone?.trim() || null,
              accountType: input.accountType === 'PROVIDER' ? 'PROVIDER' : 'CUSTOMER',
              categoryIds: Array.isArray(input.categoryIds)
                ? [...new Set(input.categoryIds.map((id) => id.trim()).filter(Boolean))]
                : [],
              yearsExp: typeof input.yearsExp === 'number' ? input.yearsExp : null,
              city: input.city?.trim() || null,
              address: input.address?.trim() || null,
            },
          }
        : {}),
    };

    await this.prisma.setting.upsert({
      where: { key: this.otpKey(email) },
      update: { value: record, group: 'auth' },
      create: { key: this.otpKey(email), group: 'auth', value: record },
    });

    const result = await this.email.sendOtp({
      to: email,
      code,
      expiresInSeconds: OTP_TTL_SECONDS,
      purpose,
      name: input.name ?? null,
    });

    const isProd = process.env.NODE_ENV === 'production';
    if (!result.delivered && isProd) {
      // Never fake success in production.
      await this.prisma.setting.deleteMany({ where: { key: this.otpKey(email) } });
      throw new BadRequestException(
        'Could not send the OTP email. Please configure an email provider and try again.',
      );
    }

    return {
      ok: true,
      message: result.delivered
        ? `OTP sent to ${email}. It is valid for ${OTP_TTL_SECONDS} seconds.`
        : `OTP generated for ${email} (email provider not configured — use the code shown below).`,
      expiresInSeconds: OTP_TTL_SECONDS,
      expiresAt: record.expiresAt,
      delivery: result.delivered ? 'sent' : 'dev',
      ...(result.delivered || isProd ? {} : { devCode: code }),
    };
  }

  /**
   * Verifies an OTP using the server-stored expiry. On success the record is
   * destroyed so a code can never be reused.
   */
  async verifyOtp(input: {
    email: string;
    code: string;
    purpose: OtpPurpose;
    name?: string;
    password?: string;
    phone?: string;
    organizationName?: string;
  }): Promise<AuthResult & { emailVerified: boolean }> {
    const email = input.email.toLowerCase().trim();
    const now = Date.now();

    const row = await this.prisma.setting.findUnique({ where: { key: this.otpKey(email) } });
    const record = this.readOtp(row?.value);
    if (!record) {
      throw new BadRequestException({
        code: 'OTP_MISSING',
        message: 'No OTP found for this email. Please request a new one.',
      });
    }
    if (record.purpose !== input.purpose) {
      throw new BadRequestException({ code: 'OTP_MISMATCH', message: 'Invalid OTP request.' });
    }

    // Server time decides expiry — never the browser countdown.
    if (new Date(record.expiresAt).getTime() <= now) {
      await this.prisma.setting.deleteMany({ where: { key: this.otpKey(email) } });
      throw new BadRequestException({
        code: 'OTP_EXPIRED',
        message: 'OTP Expired. Please request a new OTP.',
      });
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      await this.prisma.setting.deleteMany({ where: { key: this.otpKey(email) } });
      throw new BadRequestException({
        code: 'OTP_LOCKED',
        message: 'Too many incorrect attempts. Please request a new OTP.',
      });
    }

    if (String(input.code).trim() !== record.code) {
      const attempts = record.attempts + 1;
      await this.prisma.setting.update({
        where: { key: this.otpKey(email) },
        data: {
          value: { ...record, attempts },
          updatedAt: new Date(),
        },
      });
      const left = OTP_MAX_ATTEMPTS - attempts;
      throw new BadRequestException({
        code: 'OTP_INVALID',
        message:
          left > 0
            ? `Incorrect OTP. ${left} attempt${left === 1 ? '' : 's'} remaining.`
            : 'Too many incorrect attempts. Please request a new OTP.',
      });
    }

    // Consume the code first — reuse is impossible from this point on.
    await this.prisma.setting.deleteMany({ where: { key: this.otpKey(email) } });

    if (input.purpose === 'login') {
      const user = await this.prisma.user.findUnique({
        where: { email },
        include: { roles: { include: { role: true } } },
      });
      if (!user || !user.isActive) {
        throw new UnauthorizedException('Account not found');
      }
      const tokens = await this.issueTokens(user);
      await this.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date(), emailVerified: user.emailVerified ?? new Date() },
      });
      void this.email.sendLoginAlert({ to: user.email, name: user.name, method: 'otp' });
      return { ...tokens, user: this.publicUser(user), emailVerified: true };
    }

    // purpose === 'register' → create the account now that the email is proven.
    if (!record.pending) {
      throw new BadRequestException({
        code: 'OTP_MISSING',
        message: 'Registration details expired. Please start again.',
      });
    }

    const isProvider = record.pending.accountType === 'PROVIDER';
    const roleName = isProvider ? 'PROVIDER' : 'CUSTOMER';
    const targetRole = await this.prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: {
        name: roleName,
        description: isProvider ? 'Service or space provider' : 'Default customer role',
      },
    });

    let organizationId: string | null = null;
    if (input.organizationName?.trim()) {
      const org = await this.prisma.organization.create({
        data: { name: input.organizationName.trim(), slug: this.slugify(input.organizationName) },
      });
      organizationId = org.id;
    }

    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash: record.pending.passwordHash,
        name: record.pending.name,
        phone: record.pending.phone ?? null,
        emailVerified: new Date(),
        organizationId,
        roles: { create: [{ roleId: targetRole.id }] },
        ...(isProvider
          ? {
              providerProfile: {
                create: {
                  displayName: record.pending.name,
                  categoryIds: record.pending.categoryIds ?? [],
                  yearsExp: record.pending.yearsExp ?? 1,
                  city: record.pending.city || 'Mumbai',
                  address: record.pending.address || record.pending.city || 'Mumbai',
                  lat: 19.1197,
                  lng: 72.8464,
                  headline: 'NeedSpire Service Professional',
                },
              },
            }
          : {}),
      },
      include: { roles: { include: { role: true } } },
    });

    const tokens = await this.issueTokens(user);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return { ...tokens, user: this.publicUser(user), emailVerified: true };
  }
}
